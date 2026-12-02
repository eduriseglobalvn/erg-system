import { describe, expect, it } from "vitest";

import type { QuizEditorDraftDocument, QuizEditorSummary } from "@/features/lcms/quiz/quiz-editor/api/quiz-editor-api";
import { createNewQuizProjectSettings } from "@/features/lcms/quiz/quiz-editor/api/quiz-editor-project-defaults";
import type { QuizEditorSlide } from "@/features/lcms/quiz/quiz-editor/types/quiz-editor-types";
import { recordPublished } from "./quiz-publish-state";
import { BANK_PACKAGE_SUBTITLE, buildTopicRail, countAllQuestions, unassignedQuizId } from "./topic-rail";

const topics = [{ id: "t1", label: "Phân số" }, { id: "t2", label: "Hình học" }];
const summary = (id: string, over: Partial<QuizEditorSummary> = {}): QuizEditorSummary => ({
  id, title: id, categoryId: "t1", status: "draft", questionCount: 7, updatedAt: "2026-01-01T00:00:00Z", ...over,
});
const slide = (id: string, kind: QuizEditorSlide["kind"] = "multiple-choice"): QuizEditorSlide => ({ id, title: id, kind });
const draft = (quizId: string, slides: QuizEditorSlide[], settings = createNewQuizProjectSettings()) =>
  ({ quizId, settings, tree: [{ id: "g", title: "g", slides, rule: "all", randomCount: 0 }] }) as unknown as QuizEditorDraftDocument;

describe("buildTopicRail", () => {
  it("joins a quiz to its topic by categoryId and keeps topic order", () => {
    const rows = buildTopicRail(topics, [summary("q1")], {});
    expect(rows.map((row) => [row.id, row.label, row.quizId])).toEqual([["t1", "Phân số", "q1"], ["t2", "Hình học", null]]);
  });

  it("takes the latest updatedAt among duplicates and ignores deleted quizzes", () => {
    const rows = buildTopicRail(topics, [
      summary("old", { updatedAt: "2026-01-01T00:00:00Z" }),
      summary("new", { updatedAt: "2026-02-01T00:00:00Z" }),
      summary("gone", { updatedAt: "2026-03-01T00:00:00Z", status: "deleted" }),
    ], {});
    expect(rows[0]!.quizId).toBe("new");
  });

  it("gives a topic without a quiz none, 0 and no slides", () => {
    expect(buildTopicRail(topics, [], {})[1]).toEqual({ id: "t2", label: "Hình học", quizId: null, questionCount: 0, lifecycle: "none", slides: [] });
  });

  it("uses the summary count before the draft loads, then counts question slides in the draft", () => {
    expect(buildTopicRail(topics, [summary("q1")], {})[0]!.questionCount).toBe(7);
    const slides = [slide("a"), slide("b"), slide("i", "info-slide"), slide("r", "result-slide")];
    const row = buildTopicRail(topics, [summary("q1")], { q1: draft("q1", slides) })[0]!;
    expect(row.questionCount).toBe(2);
    expect(row.slides.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("derives the lifecycle from the summary status, then from the draft fingerprints", () => {
    expect(buildTopicRail(topics, [summary("q1", { status: "published" })], {})[0]!.lifecycle).toBe("published");
    const a = slide("a");
    const settings = recordPublished(createNewQuizProjectSettings(), [a]);
    expect(buildTopicRail(topics, [summary("q1")], { q1: draft("q1", [a], settings) })[0]!.lifecycle).toBe("published");
    expect(buildTopicRail(topics, [summary("q1")], { q1: draft("q1", [{ ...a, title: "edited" }], settings) })[0]!.lifecycle).toBe("changed");
  });

  it("reads the open quiz from the live editor, not its server draft", () => {
    const a = slide("a");
    const settings = recordPublished(createNewQuizProjectSettings(), [a]);
    const live = { quizId: "q1", topicId: "t1", settings, slides: [{ ...a, title: "edited" }, slide("b"), slide("i", "info-slide")] };
    const [open, other] = buildTopicRail(topics, [summary("q1"), summary("q2", { categoryId: "t2" })], { q1: draft("q1", [a], settings) }, live);
    expect([open!.questionCount, open!.lifecycle]).toEqual([2, "changed"]);
    expect(open!.slides.map((item) => item.id)).toEqual(["a", "b"]);
    expect([other!.questionCount, other!.lifecycle]).toEqual([7, "draft"]);
  });

  it("lets the open quiz claim its topic before the workspace lists it", () => {
    const live = { quizId: "q9", topicId: "t1", settings: createNewQuizProjectSettings(), slides: [slide("a"), slide("b")] };
    const [row] = buildTopicRail(topics, [], {}, live);
    expect([row!.quizId, row!.questionCount, row!.lifecycle]).toEqual(["q9", 2, "draft"]);
  });
});

describe("unassignedQuizId", () => {
  it("picks the latest live quiz with no topic, and none when every quiz has one", () => {
    expect(unassignedQuizId([summary("q1")])).toBeNull();
    expect(unassignedQuizId([
      summary("old", { categoryId: undefined, updatedAt: "2026-01-01T00:00:00Z" }),
      summary("new", { categoryId: undefined, updatedAt: "2026-02-01T00:00:00Z" }),
      summary("gone", { categoryId: undefined, updatedAt: "2026-03-01T00:00:00Z", status: "deleted" }),
      summary("topic", { updatedAt: "2026-04-01T00:00:00Z" }),
    ])).toBe("new");
    expect(unassignedQuizId([
      summary("loose", { categoryId: undefined, updatedAt: "2026-01-01T00:00:00Z" }),
      summary("package", { categoryId: undefined, subtitle: BANK_PACKAGE_SUBTITLE, updatedAt: "2026-02-01T00:00:00Z" }),
    ])).toBe("loose");
  });
});

describe("countAllQuestions (B1/B4)", () => {
  const blank = (id: string): QuizEditorSlide => ({ id, title: "  ", kind: "multiple-choice" });
  const summaries = [summary("q1"), summary("loose", { categoryId: null, questionCount: 4 })];

  it("adds the topicless quiz to the topic counts and skips blank questions", () => {
    const drafts = { q1: draft("q1", [slide("a"), blank("b")]) };
    const rows = buildTopicRail(topics, summaries, drafts);
    expect(rows[0]!.questionCount).toBe(1);
    expect(countAllQuestions(rows, summaries, drafts)).toBe(5);
    expect(countAllQuestions(rows, summaries, { ...drafts, loose: draft("loose", [slide("x"), slide("y"), blank("z")]) })).toBe(3);
  });

  it("reads the open topicless quiz live", () => {
    const rows = buildTopicRail(topics, summaries, {});
    const openQuiz = { quizId: "loose", topicId: "all", settings: createNewQuizProjectSettings(), slides: [slide("x"), blank("z")] };
    expect(countAllQuestions(rows, summaries, {}, openQuiz)).toBe(8);
    expect(countAllQuestions(buildTopicRail(topics, [], {}), [], {}, { ...openQuiz, quizId: "new" })).toBe(1);
  });
});
