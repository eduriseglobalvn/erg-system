import { questionKindLabel } from "@/components/quiz/player-web-frame";
import { getMatchingKey, getSequenceCorrectOrder, hotspotPointsOf, isAnswerComplete, matchingRowOrder, scoreQuestion } from "@/domain/quiz/quiz";
import type { AnswerPayload, HotspotArea, HotspotImage, HotspotPoint, Question } from "@/domain/quiz/types";
import { normalizeBackendQuestion } from "@/domain/quiz/question-normalizers";
import type { LiveProgressQuestions, LiveQuestionDigest } from "@/features/lms/api/lms-live-progress-api";

/** c đúng, w sai (or partly right), p chờ chấm, - chưa làm: the same codes as the live marks. */
export type ReviewMark = "c" | "w" | "p" | "-";

/** One part of an answer: "Em chọn" against "Đáp án đúng"; `label` names the part (blank, row, item) when there are several. */
export type AnswerLine = { label?: string; chosen: string; correct: string; right: boolean };

export type AnswerReview = {
  /** 1-based position in the published package, not the student's shuffled order. */
  number: number;
  questionId: string;
  kindLabel: string;
  title: string;
  mark: ReviewMark;
  lines: AnswerLine[];
  hotspot?: { image?: HotspotImage; points: HotspotPoint[]; areas: HotspotArea[] };
};

export type PackageQuestion = { number: number; question: Question; manual: boolean };

const NONE = "(chưa chọn)";

/** The digest as the player's own question (body + key, same normaliser), in package order. */
export function packageQuestions(digest: readonly LiveQuestionDigest[]): PackageQuestion[] {
  return [...digest]
    .sort((left, right) => (left.number ?? 0) - (right.number ?? 0))
    .flatMap((item, index) => {
      const id = item.questionId ?? `question-${index + 1}`;
      const raw = { ...(item.body ?? {}), id, kind: item.kind, points: item.points ?? 1 };
      const key = { [id]: (item.answerKey ?? {}) as Record<string, unknown> };
      const question = normalizeBackendQuestion(raw, index, key, "client-first");
      if (!question) return [];
      const manual = item.gradingPolicy === "manual" || item.gradingPolicy === "survey";
      return [{ number: item.number ?? index + 1, question, manual }];
    });
}

const labelOf = (items: ReadonlyArray<{ id: string; label: string }> | undefined, id: string | undefined) =>
  !id ? NONE : items?.find((item) => item.id === id)?.label ?? id;
const join = (values: string[]) => (values.length ? values.join(", ") : NONE);

/** What the student gave and what was expected, part by part, in words a teacher reads at a glance. */
export function answerLines(question: Question, answer: AnswerPayload): AnswerLine[] {
  const result = scoreQuestion(question, answer);
  switch (question.kind) {
    case "single_choice":
    case "true_false": {
      const correct = question.choices?.filter((choice) => choice.correct) ?? [];
      return [{ chosen: labelOf(question.choices, answer.choiceId), correct: join(correct.map((c) => c.label)), right: result.correct }];
    }
    case "multiple_response": {
      const chosen = (answer.choiceIds ?? []).map((id) => labelOf(question.choices, id));
      const correct = question.choices?.filter((choice) => choice.correct).map((choice) => choice.label) ?? [];
      return [{ chosen: join(chosen), correct: join(correct), right: result.correct }];
    }
    case "short_answer":
    case "fill_blank":
      return (question.textBlanks ?? []).map((blank, index, all) => {
        const given = answer.textResponses?.[blank.id]?.trim() ?? "";
        const expected = result.correctTextResponses?.[blank.id] ?? "";
        return {
          label: all.length > 1 ? blank.label || `Chỗ trống ${index + 1}` : undefined,
          chosen: given || NONE,
          correct: blank.correctAnswers.join(" / ") || expected,
          right: blank.correctAnswers.some((value) => value.trim().toLowerCase() === given.toLowerCase()),
        };
      });
    case "numeric":
      return [{
        chosen: answer.numericValue?.trim() || NONE,
        correct: `${result.correctNumericValue ?? ""}${question.numericAnswer?.tolerance ? ` (± ${question.numericAnswer.tolerance})` : ""}`,
        right: result.correct,
      }];
    case "inline_choice":
    case "select_from_lists":
      return (question.inlineBlanks ?? []).map((blank, index, all) => ({
        label: all.length > 1 ? blank.statement || `Ô ${index + 1}` : undefined,
        chosen: answer.inlineSelections?.[blank.id] || NONE,
        correct: blank.correctOptionId,
        right: answer.inlineSelections?.[blank.id] === blank.correctOptionId,
      }));
    case "matching": {
      const responses = question.matchingResponses?.map((r) => ({ id: r.id, label: r.response }))
        ?? question.matching?.map((pair) => ({ id: pair.id, label: pair.response ?? "" }));
      const order = matchingRowOrder(question, answer);
      const key = getMatchingKey(question) ?? {};
      return (question.matching ?? []).map((pair, index) => ({
        label: pair.prompt,
        chosen: labelOf(responses, order[index] || undefined),
        correct: labelOf(responses, key[pair.id]),
        right: Boolean(order[index]) && order[index] === key[pair.id],
      }));
    }
    case "sequence": {
      const expected = getSequenceCorrectOrder(question);
      const given = answer.sequenceOrder ?? [];
      return [{
        chosen: given.length ? given.map((id) => labelOf(question.sequenceItems, id)).join(" → ") : NONE,
        correct: expected.map((id) => labelOf(question.sequenceItems, id)).join(" → "),
        right: result.correct,
      }];
    }
    case "drag_words":
      return (question.wordSlots ?? []).map((slot, index, all) => ({
        label: all.length > 1 ? `Chỗ trống ${index + 1}` : undefined,
        chosen: labelOf(question.wordBank, answer.dragWordPlacements?.[slot.id]),
        correct: labelOf(question.wordBank, slot.correctWordId),
        right: answer.dragWordPlacements?.[slot.id] === slot.correctWordId,
      }));
    case "drag_drop":
      return (question.dragDropItems ?? []).map((item) => ({
        label: item.label,
        chosen: labelOf(question.dropTargets, answer.dragDropPlacements?.[item.id]),
        correct: labelOf(question.dropTargets, item.correctTargetId),
        right: answer.dragDropPlacements?.[item.id] === item.correctTargetId,
      }));
    case "judgement_matrix":
      return (question.judgementRows ?? []).map((row) => ({
        label: row.label,
        chosen: labelOf(question.judgementColumns, answer.judgementResponses?.[row.id]),
        correct: labelOf(question.judgementColumns, row.correctColumnId),
        right: Boolean(row.correctColumnId) && answer.judgementResponses?.[row.id] === row.correctColumnId,
      }));
    case "hotspot": {
      const points = hotspotPointsOf(answer);
      return [{
        chosen: points.length
          ? points.map((point) => `Điểm (${Math.round(point.x * 100)}%, ${Math.round(point.y * 100)}%)`).join(", ") + " trên ảnh"
          : NONE,
        correct: "Vùng đúng trên ảnh",
        right: result.correct,
      }];
    }
    case "essay":
      return [{ chosen: answer.essayText?.trim() || NONE, correct: "Giáo viên chấm", right: false }];
    case "likert_scale":
      return (question.likertRows ?? []).map((row) => ({
        label: row.label,
        chosen: labelOf(question.likertScale, answer.likertResponses?.[row.id]),
        correct: "Không chấm điểm",
        right: true,
      }));
    default:
      return [];
  }
}

export function reviewMark(item: PackageQuestion, answer: AnswerPayload | undefined): ReviewMark {
  if (!answer || !isAnswerComplete(item.question, answer)) return answer && Object.keys(answer).length ? "w" : "-";
  if (item.manual || item.question.kind === "essay" || item.question.kind === "likert_scale") return "p";
  const result = scoreQuestion(item.question, answer);
  return result.correct && !result.partiallyRight ? "c" : "w";
}

export function reviewAnswer(item: PackageQuestion, answer: AnswerPayload | undefined): AnswerReview {
  const { question } = item;
  const given = answer ?? {};
  return {
    number: item.number,
    questionId: question.id,
    kindLabel: questionKindLabel(question.kind),
    title: question.title,
    mark: reviewMark(item, answer),
    lines: answer ? answerLines(question, given) : [],
    hotspot: question.kind === "hotspot"
      ? { image: question.hotspotImage, points: hotspotPointsOf(given), areas: question.hotspotAreas?.filter((area) => area.correct) ?? [] }
      : undefined,
  };
}

/** One attempt's reviews in package order (the drawer's "Xem bài làm", any attempt from the log). */
export function reviewsOfAttempt(questions: readonly LiveQuestionDigest[] | undefined, answers: Record<string, unknown> | undefined): AnswerReview[] {
  const given = (answers ?? {}) as Record<string, AnswerPayload | undefined>;
  return packageQuestions(questions ?? []).map((item) => reviewAnswer(item, given[item.question.id]));
}

/** Runtime question id → 0-based package position, over every version on screen (ids are unique per version). */
export function packageIndexOf(data: LiveProgressQuestions | undefined): Map<string, number> {
  const out = new Map<string, number>();
  for (const version of data?.versions ?? []) {
    for (const item of version.questions ?? []) {
      if (item.questionId && typeof item.number === "number") out.set(item.questionId, item.number - 1);
    }
  }
  return out;
}

/** Each student's reviews in package order, from the digest of the version that student is on. */
export function reviewsByStudent(data: LiveProgressQuestions | undefined): Map<string, AnswerReview[]> {
  const out = new Map<string, AnswerReview[]>();
  if (!data) return out;
  const versions = new Map((data.versions ?? []).map((version) => [version.quizVersionId, packageQuestions(version.questions ?? [])]));
  for (const attempt of data.attempts ?? []) {
    const questions = versions.get(attempt.quizVersionId);
    if (!attempt.studentId || !questions) continue;
    const answers = (attempt.answers ?? {}) as Record<string, AnswerPayload | undefined>;
    out.set(attempt.studentId, questions.map((item) => reviewAnswer(item, answers[item.question.id])));
  }
  return out;
}

export type QuestionSummary = {
  number: number;
  questionId: string;
  kindLabel: string;
  title: string;
  answered: number;
  wrong: number;
  /** Students who answered wrong, with what they gave (first part only, shortened for the list). */
  wrongStudents: Array<{ studentId: string; chosen: string }>;
  /** Most frequent wrong answers, most common first. */
  commonWrong: Array<{ chosen: string; count: number }>;
};

/** "Theo câu hỏi": per question, how many answered, how many got it wrong and what they gave. */
export function summarizeQuestions(reviews: Map<string, AnswerReview[]>): QuestionSummary[] {
  const byQuestion = new Map<string, QuestionSummary & { counts: Map<string, number> }>();
  for (const [studentId, list] of reviews) {
    for (const review of list) {
      let row = byQuestion.get(review.questionId);
      if (!row) {
        row = { number: review.number, questionId: review.questionId, kindLabel: review.kindLabel, title: review.title, answered: 0, wrong: 0, wrongStudents: [], commonWrong: [], counts: new Map() };
        byQuestion.set(review.questionId, row);
      }
      if (review.mark === "-") continue;
      row.answered++;
      if (review.mark !== "w") continue;
      row.wrong++;
      const chosen = review.lines.filter((line) => !line.right).map((line) => (line.label ? `${line.label}: ${line.chosen}` : line.chosen)).join("; ");
      row.wrongStudents.push({ studentId, chosen });
      row.counts.set(chosen, (row.counts.get(chosen) ?? 0) + 1);
    }
  }
  return [...byQuestion.values()]
    .sort((left, right) => left.number - right.number)
    .map(({ counts, ...row }) => ({
      ...row,
      commonWrong: [...counts].map(([chosen, count]) => ({ chosen, count })).sort((a, b) => b.count - a.count).slice(0, 3),
    }));
}
