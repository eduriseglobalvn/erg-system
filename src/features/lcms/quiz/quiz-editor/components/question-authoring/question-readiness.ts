import { getMatchingKey } from "@/domain/quiz/quiz";
import type { Question, QuestionImage } from "@/domain/quiz/types";

export type ReadinessArea = "title" | "image" | "answers";
/** warning: shown to the author but does not make the question unready (publish still allowed). */
export type ReadinessIssue = { code: string; area: ReadinessArea; message: string; warning?: true };
export type QuestionReadiness = { ready: boolean; issues: ReadinessIssue[] };

const filled = (text: string | undefined, image?: QuestionImage) => Boolean(text?.trim()) || Boolean(image);

function assertNever(value: never): never {
  throw new Error(`Unhandled question kind: ${String(value)}`);
}

function answerIssues(question: Question, context: { hasQuestionImage: boolean }): ReadinessIssue[] {
  const issues: ReadinessIssue[] = [];
  const add = (code: string, message: string, area: ReadinessArea = "answers") =>
    issues.push({ code, area, message });

  switch (question.kind) {
    case "single_choice":
    case "multiple_response": {
      // Readiness only: blanks stay in the data because the teacher may still be typing.
      const choices = (question.choices ?? []).filter((choice) => filled(choice.label, choice.image));
      // A tick on a still-blank option counts at once, so "Chưa chọn đáp án đúng" clears on the click (E6); blank-option still blocks.
      const correct = (question.choices ?? []).filter((choice) => choice.correct).length;
      if (choices.length < 2) add("min-options", "Cần ít nhất 2 phương án có chữ");
      if (choices.length < (question.choices ?? []).length) add("blank-option", "Xoá phương án trống hoặc điền chữ");
      if (correct === 0) add("no-correct", "Chưa chọn đáp án đúng");
      else if (question.kind === "single_choice" && correct > 1) {
        add("many-correct", "Chỉ được chọn 1 đáp án đúng");
      }
      break;
    }
    case "true_false":
      if (!(question.choices ?? []).some((choice) => choice.correct)) {
        add("no-correct", "Chưa chọn đáp án đúng");
      }
      break;
    case "likert_scale": {
      if (!(question.likertRows ?? []).some((row) => row.label.trim())) {
        add("no-rows", "Cần ít nhất 1 nhận định");
      }
      const scale = question.likertScale ?? [];
      if (scale.length < 2 || scale.some((point) => !point.label.trim())) {
        add("scale-label", "Mọi mức cần có nhãn");
      }
      if (scale.length > 7) add("scale-max", "Thang chỉ có tối đa 7 mức");
      break;
    }
    case "judgement_matrix": {
      const rows = question.judgementRows ?? [];
      const columns = question.judgementColumns ?? [];
      const columnIds = new Set(columns.map((column) => column.id));
      if (!rows.some((row) => row.label.trim())) add("no-rows", "Cần ít nhất 1 nhận định");
      else if (rows.some((row) => !row.label.trim())) add("blank-row", "Xoá nhận định trống hoặc điền chữ");
      if (rows.some((row) => !row.correctColumnId || !columnIds.has(row.correctColumnId))) {
        add("no-correct", "Mỗi nhận định cần chọn 1 cột đúng");
      }
      if (columns.length < 2 || columns.some((column) => !column.label.trim())) {
        add("column-label", "Cần ít nhất 2 cột và cột nào cũng có nhãn");
      }
      if (columns.length > 7) add("column-max", "Chỉ có tối đa 7 cột");
      break;
    }
    case "fill_blank": {
      const blanks = question.textBlanks ?? [];
      if (blanks.length === 0) add("no-blank", "Chưa có ô trống");
      // Index 0 is the word in the sentence; an emptied one would make an empty reply count as correct.
      else if (blanks.some((blank) => !blank.correctAnswers[0]?.trim())) {
        add("blank-answer", "Ô trống cần có đáp án");
      }
      break;
    }
    case "inline_choice":
    case "select_from_lists": {
      const blanks = question.inlineBlanks ?? [];
      if (blanks.length === 0) add("no-blank", "Chưa có ô trống");
      else if (
        blanks.some(
          (blank) =>
            blank.options.filter((option) => option.trim()).length < 2 ||
            new Set(blank.options.map((option) => option.trim())).size < blank.options.length ||
            !blank.correctOptionId ||
            !blank.options.includes(blank.correctOptionId),
        )
      ) {
        add("blank-options", "Mỗi ô cần ít nhất 2 lựa chọn và 1 đáp án đúng");
      }
      break;
    }
    case "drag_words": {
      const slots = question.wordSlots ?? [];
      const bank = question.wordBank ?? [];
      if (!slots.length) add("no-blank", "Chưa có ô trống");
      else if (slots.some((slot) => !bank.some((word) => word.id === slot.correctWordId && word.label.trim()))) {
        add("blank-word", "Ô trống chưa có từ đúng");
      }
      // Grading goes by word id, so two slots with the same word fail a learner who places the copies crosswise.
      const words = slots
        .map((slot) => bank.find((word) => word.id === slot.correctWordId)?.label.trim().toLowerCase())
        .filter(Boolean);
      if (new Set(words).size < words.length) add("blank-word-duplicate", "Hai ô trống không được dùng cùng một từ");
      break;
    }
    case "short_answer": {
      // The client grader requires every blank, so one empty blank makes the question unanswerable.
      const blanks = question.textBlanks ?? [];
      if (!blanks.length || blanks.some((blank) => !blank.correctAnswers.some((answer) => answer.trim()))) {
        add("no-answer", "Chưa có đáp án đúng");
      }
      break;
    }
    case "numeric": {
      const answer = question.numericAnswer;
      if (!answer || typeof answer.correctValue !== "number" || !Number.isFinite(answer.correctValue)) {
        add("numeric-value", "Đáp số phải là số");
      }
      const tolerance = answer?.tolerance ?? 0;
      if (answer && !(Number.isFinite(tolerance) && tolerance >= 0)) {
        add("numeric-tolerance", "Sai số phải là số ≥ 0");
      }
      break;
    }
    case "sequence": {
      const items = question.sequenceItems ?? [];
      const steps = items.filter((item) => filled(item.label, item.image)).length;
      if (steps < 2) add("min-steps", "Cần ít nhất 2 bước có chữ");
      if (steps < items.length) add("blank-step", "Xoá bước trống hoặc điền chữ");
      break;
    }
    case "matching": {
      const pairs = question.matching ?? [];
      if (pairs.length < 2) add("min-pairs", "Cần ít nhất 2 cặp");
      const key = getMatchingKey(question);
      const responses = question.matchingResponses ?? [];
      // Responses without a key: the answer side cannot be judged yet, so only the prompts count.
      const keyMissing = !key && Boolean(question.matchingResponses);
      const incomplete = pairs.some((pair) => {
        if (keyMissing) return !filled(pair.prompt, pair.promptImage);
        const linked = responses.find((response) => response.id === key?.[pair.id]);
        const responseOk =
          filled(pair.response, pair.responseImage) ||
          (linked ? filled(linked.response, linked.responseImage) : false);
        return !filled(pair.prompt, pair.promptImage) || !responseOk;
      });
      if (incomplete) add("pair-sides", "Mỗi cặp cần đủ hai vế");
      if (keyMissing) add("pair-key", "Chưa rõ cặp nào đúng. Ghép đúng các cặp rồi bấm “Các cặp đã đúng”.");
      break;
    }
    case "drag_drop":
      if ((question.dropTargets ?? []).filter((target) => target.label.trim()).length < 2) {
        add("min-groups", "Cần ít nhất 2 nhóm");
      }
      if ((question.dropTargets ?? []).some((target) => !target.label.trim())) {
        add("blank-group", "Đặt tên cho mọi nhóm");
      }
      if (!(question.dragDropItems ?? []).some((item) => filled(item.label, item.image))) {
        add("min-items", "Cần ít nhất 1 mục");
      }
      if ((question.dragDropItems ?? []).some((item) => !filled(item.label, item.image))) {
        add("blank-item", "Xoá mục trống hoặc điền chữ");
      }
      {
        const targetIds = new Set((question.dropTargets ?? []).map((target) => target.id));
        if ((question.dragDropItems ?? []).some((item) => !targetIds.has(item.correctTargetId))) {
          add("item-group", "Mỗi mục cần thuộc một nhóm");
        }
      }
      break;
    case "hotspot":
      if (!context.hasQuestionImage) add("no-image", "Chưa có ảnh", "image");
      if (!(question.hotspotAreas ?? []).some((area) => area.correct)) {
        add("no-correct-area", "Chưa có vùng đúng");
      }
      break;
    case "essay":
      break;
    default:
      return assertNever(question.kind);
  }
  return issues;
}

// "hình 1", "hình bên dưới", "ảnh sau đây", "hình bên:"… but not "màn hình", "máy ảnh", nor a bare
// "bên"/"trên" running on into a place ("ảnh trên Google", "ảnh bên phải phù hợp…"). Lookahead only: Safari 15 cannot parse lookbehind.
const IMAGE_REFERENCE =
  /(^|[^\p{L}])(màn\s+|máy\s+)?(?:hình(?:\s+ảnh)?|ảnh)\s+(?:\d|số\s*\d|dưới|sau\s+đây|minh\s+h|(?:bên|ở)\s+(?:dưới|trên|đây)|(?:bên|trên)(?=\s*(?:đây|$|[^\p{L}\s])))/giu;

const answerImages = (question: Question) => [
  ...(question.choices ?? []).map((choice) => choice.image),
  ...(question.sequenceItems ?? []).map((item) => item.image),
  ...(question.dragDropItems ?? []).map((item) => item.image),
  ...(question.matching ?? []).flatMap((pair) => [pair.promptImage, pair.responseImage]),
  ...(question.matchingResponses ?? []).map((response) => response.responseImage),
];

/** An image whose upload failed is saved with an empty url: the learner would get a broken picture. */
const hasEmptyImage = (question: Question) =>
  [question.contentImage, question.hotspotImage, ...answerImages(question)].some((image) => image && !image.url?.trim());

/** The title points at a picture the question does not have (B3): typed from a paper test, the picture was left out. */
function missingReferencedImage(question: Question, hasQuestionImage: boolean): boolean {
  if (hasQuestionImage || question.contentImage || question.kind === "hotspot") return false;
  if (answerImages(question).some(Boolean)) return false;
  return [...question.title.normalize("NFC").matchAll(IMAGE_REFERENCE)].some((match) => !match[2]);
}

export function assessQuestionReadiness(
  question: Question | null,
  context: { hasQuestionImage: boolean; hasEmptySlideImage?: boolean },
): QuestionReadiness {
  if (!question) {
    return { ready: false, issues: [{ code: "empty", area: "answers", message: "Câu hỏi chưa có nội dung" }] };
  }
  const issues: ReadinessIssue[] = [];
  if (!question.title.trim()) issues.push({ code: "title", area: "title", message: "Chưa có đề bài" });
  if (missingReferencedImage(question, context.hasQuestionImage)) {
    // Only a guess from the wording: exam stems often say "như hình minh họa" with no picture needed, so it hints, never blocks publish.
    issues.push({ code: "referenced-image", area: "image", message: "Đề bài nhắc tới hình nhưng chưa có ảnh", warning: true });
  }
  if (context.hasEmptySlideImage || hasEmptyImage(question)) {
    issues.push({ code: "empty-image", area: "image", message: "Có ảnh chưa tải lên" });
  }
  issues.push(...answerIssues(question, context));
  return { ready: issues.every((issue) => issue.warning), issues };
}

export function readinessLabel(readiness: QuestionReadiness): string {
  if (readiness.ready) return "Sẵn sàng";
  const [first, ...rest] = readiness.issues.filter((issue) => !issue.warning);
  return rest.length ? `${first.message} · còn ${rest.length} chỗ khác` : first.message;
}

/** A question's title as lists show it: a blank (or spaces-only) title reads "(Chưa có đề bài)" everywhere. */
export const questionTitleText = (title: string) => title.trim() || "(Chưa có đề bài)";
