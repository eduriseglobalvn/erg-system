import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import type { QuestionListRow } from "@/features/lcms/quiz/quiz-editor/components/quiz-list/question-table-row";
import { deleteListQuestions } from "@/features/lcms/quiz/quiz-editor/hooks/delete-list-questions";
import type { TopicRow } from "@/features/lcms/quiz/quiz-editor/model/topic-rail";

const { loadQuizEditorDraft, saveQuizEditorDraft } = vi.hoisted(() => ({ loadQuizEditorDraft: vi.fn(), saveQuizEditorDraft: vi.fn() }));
vi.mock("@/features/lcms/quiz/quiz-editor/api/quiz-editor-api", () => ({ loadQuizEditorDraft, saveQuizEditorDraft }));

const topic = (quizId: string) => ({ id: `t-${quizId}`, label: quizId, quizId, questionCount: 2, lifecycle: "draft", slides: [] }) as TopicRow;
const row = (slideId: string, at: { groupId?: string; quizId?: string }): QuestionListRow => ({
  slide: { id: slideId, title: slideId, kind: "multiple-choice" },
  number: 1,
  groupId: at.groupId ?? null,
  topic: at.quizId ? topic(at.quizId) : null,
  onServer: true,
});
const draft = (quizId: string, slideIds: string[]) => ({
  quizId, draftId: `d-${quizId}`, docVersion: 3, settings: {}, playerTemplate: {},
  tree: [{ id: "g", slides: slideIds.map((id) => ({ id, title: id, kind: "multiple-choice" })) }],
});

describe("deleteListQuestions", () => {
  it("removes open-quiz rows locally and every other row from its own quiz draft", async () => {
    loadQuizEditorDraft.mockImplementation(async (quizId: string) => draft(quizId, ["s1", "s2", "keep"]));
    saveQuizEditorDraft.mockResolvedValue({});
    const removeSlides = vi.fn();

    const failed = await deleteListQuestions(
      new QueryClient(),
      [row("o1", { groupId: "g1" }), row("s1", { quizId: "qa" }), row("s2", { quizId: "qa" }), row("s1", { quizId: "qb" })],
      removeSlides,
    );

    expect(failed).toBe(0);
    expect(removeSlides).toHaveBeenCalledExactlyOnceWith(["o1"]);
    const saved = Object.fromEntries(saveQuizEditorDraft.mock.calls.map(([input]) => [input.quizId, input]));
    expect(Object.keys(saved).sort()).toEqual(["qa", "qb"]);
    expect(saved.qa.docVersion).toBe(3);
    expect(saved.qa.tree[0].slides.map((slide: { id: string }) => slide.id)).toEqual(["keep"]);
    expect(saved.qb.tree[0].slides.map((slide: { id: string }) => slide.id)).toEqual(["s2", "keep"]);
  });

  it("counts a quiz whose save failed", async () => {
    loadQuizEditorDraft.mockImplementation(async (quizId: string) => draft(quizId, ["s1"]));
    saveQuizEditorDraft.mockRejectedValueOnce(new Error("409"));

    expect(await deleteListQuestions(new QueryClient(), [row("s1", { quizId: "qa" })], vi.fn())).toBe(1);
  });
});
