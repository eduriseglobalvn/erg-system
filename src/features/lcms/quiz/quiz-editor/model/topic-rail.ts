import type { QuizEditorDraftDocument, QuizEditorSummary } from "@/features/lcms/quiz/quiz-editor/api/quiz-editor-api";
import { fingerprintedSlides, quizLifecycle, type QuizLifecycle } from "@/features/lcms/quiz/quiz-editor/model/quiz-publish-state";
import type { QuizEditorSlide, QuizProjectSettings } from "@/features/lcms/quiz/quiz-editor/types/quiz-editor-types";

export type TopicRow = {
  id: string;
  label: string;
  quizId: string | null;
  questionCount: number;
  lifecycle: QuizLifecycle;
  slides: QuizEditorSlide[];
};

/** The quiz open in the editor: its live state, ahead of the server draft until the next autosave lands. */
export type OpenQuiz = { quizId: string; topicId: string; settings: QuizProjectSettings; slides: QuizEditorSlide[] };

/** The topic's current quiz: the latest non-deleted one (ISO timestamps compare as text). */
function latestQuizByTopic(summaries: readonly QuizEditorSummary[]) {
  const latest = new Map<string, QuizEditorSummary>();
  for (const summary of summaries) {
    if (!summary.categoryId || summary.status === "deleted") continue;
    const current = latest.get(summary.categoryId);
    if (!current || (summary.updatedAt ?? "") > (current.updatedAt ?? "")) latest.set(summary.categoryId, summary);
  }
  return latest;
}

/** Subtitle of a package made from bank rows ("Tạo gói bài tập"): it has no topic either, but is not the Level's own quiz. */
export const BANK_PACKAGE_SUBTITLE = "Gói bài tập";

/**
 * The Level's quiz without a topic: questions added in "Tất cả" with no topic picked live there.
 * shortcut: packages made before BANK_PACKAGE_SUBTITLE existed carry no marker and can still be taken for it.
 */
export function unassignedQuizId(summaries: readonly QuizEditorSummary[]) {
  let latest: QuizEditorSummary | undefined;
  for (const summary of summaries) {
    if (summary.categoryId || summary.subtitle === BANK_PACKAGE_SUBTITLE || summary.status === "deleted") continue;
    if (!latest || (summary.updatedAt ?? "") > (latest.updatedAt ?? "")) latest = summary;
  }
  return latest?.id ?? null;
}

/** A blank question ("(Chưa có đề bài)") is not counted: it is a row the teacher has not written yet. */
const countAuthored = (slides: readonly QuizEditorSlide[]) => slides.filter((slide) => slide.title.trim()).length;

/**
 * "Tất cả": every topic's questions plus the Level's topicless quiz, which the list shows there too.
 * The topicless quiz is read live when it is the open one, else from its draft, else from the server's count.
 */
export function countAllQuestions(
  rows: readonly TopicRow[],
  summaries: readonly QuizEditorSummary[],
  drafts: Readonly<Record<string, QuizEditorDraftDocument | undefined>>,
  openQuiz: OpenQuiz | null = null,
): number {
  const topics = rows.reduce((sum, row) => sum + row.questionCount, 0);
  const looseId = unassignedQuizId(summaries);
  // "all" topicId: the topicless quiz this tab just created, before the workspace refetch lists it.
  if (openQuiz && (openQuiz.quizId === looseId || (openQuiz.topicId === "all" && !rows.some((row) => row.quizId === openQuiz.quizId)))) {
    return topics + countAuthored(fingerprintedSlides(openQuiz.slides));
  }
  if (!looseId) return topics;
  const draft = drafts[looseId];
  return topics + (draft
    ? countAuthored(fingerprintedSlides(draft.tree.flatMap((group) => group.slides)))
    : (summaries.find((summary) => summary.id === looseId)?.questionCount ?? 0));
}

export function buildTopicRail(
  topics: readonly { id: string; label: string }[],
  summaries: readonly QuizEditorSummary[],
  drafts: Readonly<Record<string, QuizEditorDraftDocument | undefined>>,
  openQuiz: OpenQuiz | null = null,
): TopicRow[] {
  const latest = latestQuizByTopic(summaries);
  return topics.map(({ id, label }) => {
    const summary = latest.get(id);
    // A quiz this tab just created is open before the workspace refetch lists it: it claims its topic.
    const open = openQuiz && (summary ? openQuiz.quizId === summary.id : openQuiz.topicId === id) ? openQuiz : null;
    if (!summary && !open) return { id, label, quizId: null, questionCount: 0, lifecycle: "none", slides: [] };
    const quizId = summary?.id ?? open!.quizId;
    const draft = drafts[quizId];
    const slides = fingerprintedSlides(open?.slides ?? draft?.tree.flatMap((group) => group.slides) ?? []);
    return {
      id,
      label,
      quizId,
      questionCount: open || draft ? countAuthored(slides) : (summary?.questionCount ?? 0),
      // Before the draft loads, the server status is all there is.
      lifecycle: quizLifecycle({ quizId, serverStatus: summary?.status ?? null, settings: open?.settings ?? draft?.settings ?? {}, slides }),
      slides,
    };
  });
}
