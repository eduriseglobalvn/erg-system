import { defaultQuizTextStyle } from "@/features/lcms/quiz/quiz-editor/components/quiz-editor-text-style";
import type { Question } from "@/domain/quiz/types";
import { judgementTrueFalseColumns } from "@/features/lcms/quiz/quiz-editor/components/question-authoring/judgement-columns";
import { likertPresetLabels } from "@/features/lcms/quiz/quiz-editor/components/question-authoring/likert-presets";
import {
  createMockChoice,
  createMockFeedbackRows,
  createMockQuestionOptions,
} from "@/features/lcms/quiz/quiz-editor/api/quiz-editor-project-defaults";
import type {
  QuestionType,
  QuizEditorChoice,
  QuizEditorDragDropItem,
  QuizEditorFeedbackRow,
  QuizEditorSlide,
  QuizEditorSlideOptions,
  QuizProjectSettings,
} from "@/features/lcms/quiz/quiz-editor/types/quiz-editor-types";

function createChoice(id: string, label: string, correct = false): QuizEditorChoice {
  return createMockChoice(id, label, correct);
}

function createFeedbackRows(correct: string, incorrect: string): QuizEditorFeedbackRow[] {
  return createMockFeedbackRows(correct, incorrect);
}

function createQuestionOptions(
  patch: Partial<QuizEditorSlideOptions> = {},
): QuizEditorSlideOptions {
  return createMockQuestionOptions(patch);
}

type CreateId = (prefix: string) => string;

export function buildQuestionSlide(
  type: QuestionType,
  quizProject: QuizProjectSettings,
  createId: CreateId,
): QuizEditorSlide {
  // No message yet: "+ Khi đúng" / "+ Khi sai" open the boxes (spec §5). The rows keep the points.
  const defaultFeedbackRows = createFeedbackRows("", "").map((row) =>
    row.kind === "correct"
      ? { ...row, score: quizProject.questionDefaults.positivePoints }
      : { ...row, score: quizProject.questionDefaults.negativePoints },
  );

  // A new question starts empty so placeholder text can never count as authored content. Choice questions get 4 options
  // (IC3 items have 4-5), a sequence 3 steps.
  const choiceLabels = type === "true-false" ? ["Đúng", "Sai"] : Array<string>(type === "sequence" ? 3 : 4).fill("");
  // A sequence slide mirrors its steps as choices (all "correct"), matching what the runtime sync writes back.
  const choices = type === "sequence"
    ? choiceLabels.map((label) => createChoice(createId("step"), label, true))
    : choiceLabels.map((label) => createChoice(createId("choice"), label));

  const isMatchQuestion = type === "matching" || type === "drag-and-drop";
  const id = createId("slide");
  const runtimeQuestion = buildRuntimeQuestion(type, id, choices, quizProject.questionDefaults.positivePoints, createId);
  // Mirrors the pairs and classification items as mapRuntimeDragDropItems writes them (every label is still empty).
  const matchItems: QuizEditorDragDropItem[] = [...(runtimeQuestion?.matching ?? []), ...(runtimeQuestion?.dragDropItems ?? [])].map((item) => ({
    id: item.id,
    label: "",
    emoji: "",
    target: "",
    media: null,
    targetMedia: null,
  }));

  return {
    id,
    title: "",
    kind: type,
    textStyle: {
      ...defaultQuizTextStyle,
      fontFamily: quizProject.questionDefaults.questionFont,
    },
    textStyles: {
      answer: {
        fontFamily: quizProject.questionDefaults.answerFont,
      },
    },
    choiceControlType: type === "multiple-choice" || type === "true-false" ? "radio" : "checkbox",
    choices: isMatchQuestion ? [] : choices,
    dragDropItems: isMatchQuestion ? matchItems : undefined,
    feedbackRows: defaultFeedbackRows,
    options: createQuestionOptions({
      shuffleAnswers: quizProject.questionDefaults.shuffleAnswers,
      matchingAuthoringMode: isMatchQuestion ? "edit" : undefined,
    }),
    ...(runtimeQuestion ? { runtimeQuestion } : {}),
  };
}

// Only kinds that have an authoring surface get a runtime question up front.
export function buildRuntimeQuestion(
  type: QuestionType,
  id: string,
  choices: QuizEditorChoice[],
  points: number,
  createId: CreateId,
): Question | undefined {
  const base = { id, title: "", points, feedback: { correct: "", incorrect: "", partial: "" } };
  const runtimeChoices = choices.map(({ id: choiceId, label, correct }) => ({ id: choiceId, label, correct }));
  switch (type) {
    case "multiple-response":
      return { ...base, kind: "multiple_response", choices: runtimeChoices };
    case "true-false":
      return { ...base, kind: "true_false", choices: runtimeChoices };
    case "likert-scale":
      return {
        ...base,
        kind: "likert_scale",
        likertScale: likertPresetLabels("agree", 5).map((label, index) => ({ id: `scale-${index + 1}`, label, value: index + 1 })),
        likertRows: [{ id: createId("row"), label: "" }],
      };
    case "judgement-matrix":
      return { ...base, kind: "judgement_matrix", judgementColumns: judgementTrueFalseColumns(), judgementRows: [{ id: createId("row"), label: "" }] };
    case "sequence": {
      const sequenceItems = choices.map(({ id: stepId, label }) => ({ id: stepId, label }));
      return { ...base, kind: "sequence", sequenceItems, sequenceCorrectOrder: sequenceItems.map((item) => item.id) };
    }
    case "fill-in-the-blanks":
      return { ...base, kind: "fill_blank", textBlanks: [] };
    case "select-from-lists":
      return { ...base, kind: "select_from_lists", inlineBlanks: [] };
    case "drag-the-words":
      return { ...base, kind: "drag_words", wordSlots: [], wordBank: [] };
    case "short-answer":
      return { ...base, kind: "short_answer", textBlanks: [] };
    case "numeric":
      return { ...base, kind: "numeric" };
    case "matching":
      return {
        ...base,
        kind: "matching",
        matching: [1, 2, 3].map(() => ({ id: createId("pair"), prompt: "", response: "" })),
      };
    case "drag-and-drop": {
      // Each group starts with one empty item, so the teacher types straight into it (E5).
      const dropTargets = [1, 2].map(() => ({ id: createId("group"), label: "" }));
      const dragDropItems = dropTargets.map((target) => ({ id: createId("item"), label: "", correctTargetId: target.id }));
      return { ...base, kind: "drag_drop", dropTargets, dragDropItems };
    }
    case "hotspot":
      return { ...base, kind: "hotspot", hotspotAreas: [] };
    case "essay":
      return { ...base, kind: "essay", essayRubric: [] };
    default:
      return undefined;
  }
}
