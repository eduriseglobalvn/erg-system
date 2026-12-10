import { describe, expect, it } from "vitest";

import type { AnswerPayload } from "@/domain/quiz/types";
import type { LiveQuestionDigest } from "@/features/lms/api/lms-live-progress-api";
import { packageQuestions, reviewAnswer, reviewsByStudent, reviewsOfAttempt, summarizeQuestions } from "@/features/lms/components/live-progress/live-answer-review";

const one = (digest: LiveQuestionDigest, answer: AnswerPayload | undefined) => reviewAnswer(packageQuestions([digest])[0], answer);
const digest = (kind: string, body: Record<string, unknown>, answerKey: Record<string, unknown> = {}): LiveQuestionDigest =>
  ({ number: 1, questionId: "q1", kind, gradingPolicy: "auto", points: 1, body: { title: "Câu", ...body }, answerKey });

describe("live answer review, per kind", () => {
  it("single choice reads the correct choice from the answer key, not the body", () => {
    const q = digest("single_choice", { choices: [{ id: "a", label: "Hà Nội" }, { id: "b", label: "Huế" }] }, { correctChoiceId: "a" });
    const review = one(q, { choiceId: "b" });
    expect(review.mark).toBe("w");
    expect(review.kindLabel).toBeTruthy();
    expect(review.lines).toEqual([{ chosen: "Huế", correct: "Hà Nội", right: false }]);
    expect(one(q, { choiceId: "a" }).mark).toBe("c");
  });

  it("multiple response lists every choice given and expected", () => {
    const q = digest("multiple_response", { choices: [{ id: "a", label: "2", correct: true }, { id: "b", label: "3", correct: true }, { id: "c", label: "4" }] });
    expect(one(q, { choiceIds: ["a", "c"] }).lines[0]).toMatchObject({ chosen: "2, 4", correct: "2, 3", right: false });
  });

  it("fill blank shows each blank by its label", () => {
    const q = digest("fill_blank", { textBlanks: [{ id: "x", label: "Thủ đô", correctAnswers: ["Hà Nội"] }, { id: "y", label: "Sông", correctAnswers: ["Hồng"] }] });
    const review = one(q, { textResponses: { x: "hà nội", y: "Mekong" } });
    expect(review.mark).toBe("w");
    expect(review.lines).toEqual([
      { label: "Thủ đô", chosen: "hà nội", correct: "Hà Nội", right: true },
      { label: "Sông", chosen: "Mekong", correct: "Hồng", right: false },
    ]);
  });

  it("numeric shows the expected value with unit and tolerance", () => {
    const q = digest("numeric", { numericAnswer: { correctValue: 9.8, tolerance: 0.1, unit: "m/s²" } });
    expect(one(q, { numericValue: "10" }).lines[0]).toEqual({ chosen: "10", correct: "9.8 m/s² (± 0.1)", right: false });
    expect(one(q, { numericValue: "9,75" }).mark).toBe("c");
  });

  it("matching names the response picked for each prompt", () => {
    const q = digest("matching", { matching: [{ id: "p1", prompt: "Chó", response: "Dog" }, { id: "p2", prompt: "Mèo", response: "Cat" }] });
    const review = one(q, { matchingOrder: ["p2", "p1"] });
    expect(review.mark).toBe("w");
    expect(review.lines[0]).toEqual({ label: "Chó", chosen: "Cat", correct: "Dog", right: false });
  });

  it("sequence shows both orders with arrows", () => {
    const q = digest("sequence", { sequenceItems: [{ id: "s2", label: "Hai" }, { id: "s1", label: "Một" }] }, { order: ["s1", "s2"] });
    expect(one(q, { sequenceOrder: ["s2", "s1"] }).lines[0]).toEqual({ chosen: "Hai → Một", correct: "Một → Hai", right: false });
  });

  it("inline choice compares the picked option per blank", () => {
    const q = digest("inline_choice", { inlineBlanks: [{ id: "b", statement: "Mặt trời mọc ở", options: ["Đông", "Tây"], correctOptionId: "Đông" }] });
    expect(one(q, { inlineSelections: { b: "Tây" } }).lines[0]).toEqual({ chosen: "Tây", correct: "Đông", right: false });
  });

  it("drag words, drag drop and judgement matrix map ids back to labels", () => {
    const words = digest("drag_words", { wordBank: [{ id: "w1", label: "xanh" }, { id: "w2", label: "đỏ" }], wordSlots: [{ id: "s", label: "", correctWordId: "w1" }] });
    expect(one(words, { dragWordPlacements: { s: "w2" } }).lines[0]).toMatchObject({ chosen: "đỏ", correct: "xanh", right: false });
    const drop = digest("drag_drop", { dropTargets: [{ id: "t1", label: "Động vật" }, { id: "t2", label: "Thực vật" }], dragDropItems: [{ id: "i", label: "Cá", correctTargetId: "t1" }] });
    expect(one(drop, { dragDropPlacements: { i: "t2" } }).lines[0]).toEqual({ label: "Cá", chosen: "Thực vật", correct: "Động vật", right: false });
    const matrix = digest("judgement_matrix", { judgementColumns: [{ id: "t", label: "Đúng" }, { id: "f", label: "Sai" }], judgementRows: [{ id: "r", label: "2+2=4", correctColumnId: "t" }] });
    expect(one(matrix, { judgementResponses: { r: "t" } })).toMatchObject({ mark: "c", lines: [{ label: "2+2=4", chosen: "Đúng", correct: "Đúng", right: true }] });
  });

  it("hotspot carries the image, the point and the correct areas", () => {
    const q = digest("hotspot", {
      hotspotImage: { url: "https://cdn/map.png", width: 800, height: 600 },
      hotspotAreas: [{ id: "a", x: 0.1, y: 0.1, width: 0.2, height: 0.2, correct: true }, { id: "b", x: 0.6, y: 0.6, width: 0.2, height: 0.2, correct: false }],
    });
    const review = one(q, { hotspotPoint: { x: 0.7, y: 0.7 } });
    expect(review.mark).toBe("w");
    expect(review.lines[0].chosen).toBe("Điểm (70%, 70%) trên ảnh");
    expect(review.hotspot?.image?.url).toBe("https://cdn/map.png");
    expect(review.hotspot?.points).toEqual([{ x: 0.7, y: 0.7 }]);
    expect(review.hotspot?.areas.map((area) => area.id)).toEqual(["a"]);
    expect(one(q, { hotspotPoint: { x: 0.15, y: 0.15 } }).mark).toBe("c");
  });

  it("essay waits for the teacher and an untouched question is not wrong", () => {
    const essay = { ...digest("essay", {}), gradingPolicy: "manual" };
    expect(one(essay, { essayText: "Bài viết" }).mark).toBe("p");
    expect(one(digest("single_choice", { choices: [{ id: "a", label: "A", correct: true }] }), undefined)).toMatchObject({ mark: "-", lines: [] });
  });
});

describe("class view of the answers", () => {
  const version = {
    quizVersionId: "v1",
    questions: [
      { number: 2, questionId: "q2", kind: "single_choice", points: 1, body: { title: "Hai", choices: [{ id: "a", label: "A", correct: true }, { id: "b", label: "B" }] }, answerKey: {} },
      { number: 1, questionId: "q1", kind: "single_choice", points: 1, body: { title: "Một", choices: [{ id: "a", label: "A", correct: true }, { id: "b", label: "B" }] }, answerKey: {} },
    ],
  };
  const data = {
    versions: [version],
    attempts: [
      { studentId: "s1", quizVersionId: "v1", answers: { q1: { choiceId: "b" }, q2: { choiceId: "a" } } },
      { studentId: "s2", quizVersionId: "v1", answers: { q1: { choiceId: "b" } } },
      { studentId: "s3", quizVersionId: "v1", answers: { q1: { choiceId: "a" } } },
      { studentId: "s4", quizVersionId: "other", answers: {} },
    ],
  };

  it("keeps package order and skips attempts on an unknown version", () => {
    const reviews = reviewsByStudent(data);
    expect([...reviews.keys()]).toEqual(["s1", "s2", "s3"]);
    expect(reviews.get("s1")?.map((review) => [review.number, review.mark])).toEqual([[1, "w"], [2, "c"]]);
  });

  it("reviews one attempt from the log in package order, whatever order the answers came in", () => {
    const reviews = reviewsOfAttempt(version.questions, { q2: { choiceId: "b" }, q1: { choiceId: "a" } });
    expect(reviews.map((review) => [review.number, review.questionId, review.mark])).toEqual([[1, "q1", "c"], [2, "q2", "w"]]);
    expect(reviewsOfAttempt(undefined, undefined)).toEqual([]);
  });

  it("counts who answered and who got each question wrong, with the common wrong answer", () => {
    const [first, second] = summarizeQuestions(reviewsByStudent(data));
    expect(first).toMatchObject({ number: 1, answered: 3, wrong: 2, commonWrong: [{ chosen: "B", count: 2 }] });
    expect(first.wrongStudents.map((student) => student.studentId)).toEqual(["s1", "s2"]);
    expect(second).toMatchObject({ number: 2, answered: 1, wrong: 0 });
  });
});
