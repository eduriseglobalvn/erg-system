import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { QuizEditorWorkspaceData } from "@/features/lcms/quiz/quiz-editor/api/quiz-editor-api";

type Item = QuizEditorWorkspaceData["quizzes"]["items"][number];
const lookup = vi.hoisted(() => ({ calls: [] as { search?: string; enabled: boolean }[], items: [] as unknown[] }));
vi.mock("@/features/lcms/quiz/quiz-editor/api/quiz-editor-query", () => ({
  useQuizEditorWorkspaceQuery: (input: { search?: string }, enabled: boolean) => {
    lookup.calls.push({ search: input.search, enabled });
    return { data: enabled ? { quizzes: { items: lookup.items } } : undefined };
  },
}));
vi.mock("@/features/question-bank/api/question-bank-query", () => ({ useQuestionBankWorkspaceQuery: () => ({ data: undefined }) }));

import { useQuizEditorScopeSync } from "./use-quiz-editor-scope";

const quiz = (id: string, categoryId: string) => ({ id, title: id, subjectId: "s", levelId: "l", categoryId }) as unknown as Item;

describe("useQuizEditorScopeSync", () => {
  it("finds the open quiz by its title when the first page misses it, and reopens its topic (B5)", () => {
    lookup.items = [quiz("other", "t9"), quiz("q-far", "t3")];
    const scope = {
      selectedCourseId: "s", selectedLevelId: "l", selectedTopicId: "all",
      setSelectedCourseId: vi.fn(), setSelectedLevelId: vi.fn(), setSelectedTopicId: vi.fn(), questionBankSubjects: [],
    };
    renderHook(() => useQuizEditorScopeSync({ scope, effectiveQuizId: "q-far", quizItems: [quiz("q1", "t1")], quizTitle: " Chủ đề 3 " }));
    expect(lookup.calls.at(-1)).toEqual({ search: "Chủ đề 3", enabled: true });
    expect(scope.setSelectedTopicId).toHaveBeenCalledWith("t3");
  });

  it("does not look up when the first page already has the quiz", () => {
    lookup.calls = [];
    const scope = {
      selectedCourseId: "s", selectedLevelId: "l", selectedTopicId: "all",
      setSelectedCourseId: vi.fn(), setSelectedLevelId: vi.fn(), setSelectedTopicId: vi.fn(), questionBankSubjects: [],
    };
    renderHook(() => useQuizEditorScopeSync({ scope, effectiveQuizId: "q1", quizItems: [quiz("q1", "t1")], quizTitle: "x" }));
    expect(lookup.calls.every((call) => !call.enabled)).toBe(true);
    expect(scope.setSelectedTopicId).toHaveBeenCalledWith("t1");
  });
});
