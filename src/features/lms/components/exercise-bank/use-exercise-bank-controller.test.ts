import { describe, expect, it } from "vitest";

import { formatDateVi } from "@/domain/formatters/format-date";
import type { QuizBankItem } from "@/features/question-bank/types/question-bank-types";

import { quizToExercise } from "./use-exercise-bank-controller";

const quiz = (updatedAt: string, extra: Partial<QuizBankItem> = {}) => ({ id: "q1", title: "Quiz", kind: "quiz", status: "ready", subjectId: "math", subjectLabel: "Toán", levelId: "6", levelLabel: "Lớp 6", topicLabels: [], questionIds: [], questionCount: 5, ownerLabel: "Cô Lan", scopeLabel: "Giáo viên", updatedAt, ...extra }) as unknown as QuizBankItem;

describe("quizToExercise", () => {
  it("marks the signed-in teacher's quiz as «Của tôi», with its sharing state", () => {
    expect(quizToExercise(quiz("", { ownerUserId: "u-lan", shared: true }), "u-lan")).toMatchObject({ source: "teacher", authorName: "Của tôi", shared: true });
    expect(quizToExercise(quiz("", { ownerUserId: "u-lan" }), "u-lan")).toMatchObject({ source: "teacher", shared: false });
  });

  it("marks another teacher's shared quiz as shared and names its author", () => {
    expect(quizToExercise(quiz("", { ownerUserId: "u-lan", shared: true }), "u-minh")).toMatchObject({ source: "shared", authorName: "Cô Lan", shared: false });
  });

  it("falls back on the sharing flag when the ids are missing, and keeps system templates apart", () => {
    expect(quizToExercise(quiz(""), undefined).source).toBe("teacher");
    expect(quizToExercise(quiz("", { shared: true }), undefined).source).toBe("shared");
    expect(quizToExercise(quiz("", { scopeLabel: "Toàn công ty", ownerUserId: "u-admin" }), "u-minh")).toMatchObject({ source: "system", authorName: "Cô Lan" });
  });

  it("keeps the day of the dd/MM/yyyy label the bank mapper produces", () => {
    const exercise = quizToExercise(quiz("05/11/2026"));
    expect(exercise.updatedAt).toBe("2026-11-05");
    expect(formatDateVi(exercise.updatedAt)).toBe("05/11/2026");
  });

  it("shows no date rather than a made-up one when the quiz has none", () => {
    expect(formatDateVi(quizToExercise(quiz("")).updatedAt)).toBe("");
  });
});
