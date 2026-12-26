import { questionText } from "@/domain/quiz/question-text";
import {
  booleanValue,
  isRecord,
  keyBlanksById,
  nestedValue,
  normalizeQuestionKind,
  numberValue,
  pairMap,
  stringArray,
  stringValue,
} from "@/domain/quiz/quiz-value-normalizers";
import type { Choice, Feedback, HotspotArea, InlineBlank, Question, QuizPackage } from "@/domain/quiz/types";

export function normalizeBackendQuestion(
  value: unknown,
  questionIndex: number,
  answerKey: Record<string, Record<string, unknown>>,
  gradingMode: QuizPackage["gradingMode"],
): Question | null {
  if (!isRecord(value)) return null;

  const id = stringValue(value.id ?? value.questionId ?? value.slideId, `question-${questionIndex + 1}`);
  const kind = normalizeQuestionKind(value.kind ?? value.type);
  if (!kind) return null;

  const key = gradingMode === "server-authoritative" ? undefined : answerKey[id];
  const feedback: Feedback = {
    correct: stringValue(nestedValue(value.feedback, "correct"), "Chính xác."),
    incorrect: stringValue(nestedValue(value.feedback, "incorrect"), "Chưa chính xác."),
    partial: stringValue(nestedValue(value.feedback, "partial"), "Đúng một phần."),
  };

  return {
    id,
    kind,
    title: questionText(stringValue(value.title ?? value.question, "")) || `Câu ${questionIndex + 1}`,
    instructions: Array.isArray(value.instructions)
      ? value.instructions.filter((item): item is string => typeof item === "string").join("\n")
      : questionText(stringValue(value.description ?? value.instructions, "")),
    points: numberValue(value.points, 1),
    feedback,
    contentImage: normalizeQuestionImage(value.contentImage ?? value.image),
    choices: normalizeChoices(value.choices ?? value.options, key),
    matching: normalizeList(value.matching),
    matchingResponses: normalizeList(value.matchingResponses),
    matchingKey: normalizeMatchingKey(key) ?? (isRecord(value.matchingKey) ? value.matchingKey as Record<string, string> : undefined),
    sequenceCorrectOrder: normalizeSequenceCorrectOrder(kind, value, key, gradingMode),
    sequenceItems: normalizeList(value.sequenceItems),
    inlineBlanks: normalizeInlineBlanks(value.inlineBlanks, key),
    textBlanks: normalizeTextBlanks(value.textBlanks ?? value.blanks, key),
    numericAnswer: normalizeNumericAnswer(value.numericAnswer, key),
    wordBank: normalizeList(value.wordBank),
    wordSlots: normalizeWordSlots(value.wordSlots, key),
    dropTargets: normalizeList(value.dropTargets),
    dragDropItems: normalizeDragDropItems(value.dragDropItems, key),
    likertRows: normalizeList(value.likertRows),
    likertScale: normalizeList(value.likertScale),
    judgementColumns: normalizeList(value.judgementColumns),
    judgementRows: normalizeJudgementRows(value.judgementRows, key),
    essayRubric: normalizeList(value.essayRubric),
    hotspotImage: isRecord(value.hotspotImage) ? value.hotspotImage as Question["hotspotImage"] : undefined,
    hotspotAreas: normalizeHotspotAreas(value.hotspotAreas ?? value.regions, key),
  };
}

function normalizeChoices(value: unknown, key?: Record<string, unknown>): Choice[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const correctIds = new Set([
    ...stringArray(key?.correctChoiceIds),
    ...stringArray(key?.correctChoiceId),
  ]);
  return value.map((item, index) => {
    const record = isRecord(item) ? item : {};
    const id = stringValue(record.id, `choice-${index + 1}`);
    return {
      id,
      label: questionText(stringValue(record.label ?? record.text, "")) || `Đáp án ${index + 1}`,
      correct: booleanValue(record.correct ?? record.isCorrect, correctIds.has(id)),
      ...imageField(record),
    };
  });
}

function normalizeTextBlanks(value: unknown, key?: Record<string, unknown>): Question["textBlanks"] {
  const keyBlanks = keyBlanksById(key);
  if (!Array.isArray(value) && keyBlanks.size === 0) return undefined;
  const blanks = Array.isArray(value) ? value : Array.from(keyBlanks.keys()).map((id) => ({ id }));
  return blanks.map((item, index) => {
    const record = isRecord(item) ? item : {};
    const id = stringValue(record.id, `blank-${index + 1}`);
    return {
      id,
      label: stringValue(record.label ?? record.statement, ""),
      correctAnswers: stringArray(record.correctAnswers ?? keyBlanks.get(id)),
      placeholder: stringValue(record.placeholder, ""),
      prefix: stringValue(record.prefix, ""),
      suffix: stringValue(record.suffix, ""),
    };
  });
}

function normalizeInlineBlanks(value: unknown, key?: Record<string, unknown>): InlineBlank[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const keyBlanks = keyBlanksById(key);
  return value.map((item, index) => {
    const record = isRecord(item) ? item : {};
    const id = stringValue(record.id, `inline-${index + 1}`);
    return {
      id,
      statement: stringValue(record.statement, ""),
      options: stringArray(record.options),
      correctOptionId: stringArray(record.correctOptionId ?? keyBlanks.get(id))[0] ?? "",
      selectPosition: record.selectPosition === "before" ? "before" : "after",
      suffix: stringValue(record.suffix, ""),
    };
  });
}

function normalizeNumericAnswer(value: unknown, key?: Record<string, unknown>): Question["numericAnswer"] {
  const record = isRecord(value) ? value : {};
  const expected = numberValue(record.correctValue ?? key?.value, Number.NaN);
  if (!Number.isFinite(expected)) return undefined;
  return {
    correctValue: expected,
    tolerance: numberValue(record.tolerance ?? key?.tolerance),
    unit: typeof record.unit === "string" ? record.unit : undefined,
  };
}

function normalizeWordSlots(value: unknown, key?: Record<string, unknown>): Question["wordSlots"] {
  const keyBlanks = keyBlanksById(key);
  if (!Array.isArray(value)) return undefined;
  return value.map((item, index) => {
    const record = isRecord(item) ? item : {};
    const id = stringValue(record.id, `slot-${index + 1}`);
    return {
      id,
      label: stringValue(record.label, ""),
      correctWordId: stringArray(record.correctWordId ?? keyBlanks.get(id))[0] ?? "",
      suffix: stringValue(record.suffix, ""),
    };
  });
}

function normalizeDragDropItems(value: unknown, key?: Record<string, unknown>): Question["dragDropItems"] {
  const targetMap = pairMap(key?.targets);
  if (!Array.isArray(value)) return undefined;
  return value.map((item, index) => {
    const record = isRecord(item) ? item : {};
    const id = stringValue(record.id, `drag-${index + 1}`);
    return {
      id,
      label: stringValue(record.label, ""),
      correctTargetId: stringValue(record.correctTargetId ?? targetMap.get(id), ""),
      ...imageField(record),
    };
  });
}

function normalizeJudgementRows(value: unknown, key?: Record<string, unknown>): Question["judgementRows"] {
  const columnMap = pairMap(key?.judgements);
  if (!Array.isArray(value)) return undefined;
  return value.map((item, index) => {
    const record = isRecord(item) ? item : {};
    const id = stringValue(record.id, `row-${index + 1}`);
    const correctColumnId = stringValue(record.correctColumnId ?? columnMap.get(id), "");
    return { id, label: stringValue(record.label, ""), ...(correctColumnId && { correctColumnId }) };
  });
}

function normalizeHotspotAreas(value: unknown, key?: Record<string, unknown>): HotspotArea[] | undefined {
  const regions = Array.isArray(key?.regions) ? key?.regions : value;
  if (!Array.isArray(regions)) return undefined;
  return regions.map((item, index) => {
    const record = isRecord(item) ? item : {};
    return {
      id: stringValue(record.id, `area-${index + 1}`),
      shape: record.shape === "ellipse" || record.shape === "polygon" ? record.shape : "rect",
      x: numberValue(record.x),
      y: numberValue(record.y),
      width: numberValue(record.width),
      height: numberValue(record.height),
      correct: booleanValue(record.correct, true),
      visible: typeof record.visible === "boolean" ? record.visible : undefined,
    };
  });
}

// Backend sends the option picture as media.src; the runtime model calls it image.
function imageField(record: Record<string, unknown>) {
  const image = normalizeQuestionImage(record.image ?? record.media);
  return image ? { image } : {};
}

function normalizeQuestionImage(value: unknown): Question["contentImage"] {
  if (!isRecord(value)) return undefined;
  const url = stringValue(value.url ?? value.src, "");
  if (!url) return undefined;
  return {
    url,
    ...(typeof value.alt === "string" ? { alt: value.alt } : {}),
    ...(Number.isFinite(Number(value.width)) ? { width: Number(value.width) } : {}),
  };
}

function normalizeList<T = never>(value: unknown): T[] | undefined {
  return Array.isArray(value) ? value as T[] : undefined;
}

function normalizeMatchingKey(key?: Record<string, unknown>): Record<string, string> | undefined {
  const map = pairMap(key?.pairs);
  return map.size > 0 ? Object.fromEntries(map) : undefined;
}

// Sequence items arrive shuffled; only the key knows the order. Server-graded without a key => [] (unknown).
function normalizeSequenceCorrectOrder(
  kind: Question["kind"],
  value: Record<string, unknown>,
  key: Record<string, unknown> | undefined,
  gradingMode: QuizPackage["gradingMode"],
): string[] | undefined {
  if (kind !== "sequence") return undefined;
  const order = stringArray(key?.order);
  if (order.length > 0) return order;
  if (Array.isArray(value.sequenceCorrectOrder)) return stringArray(value.sequenceCorrectOrder);
  return gradingMode === "server-authoritative" ? [] : undefined;
}
