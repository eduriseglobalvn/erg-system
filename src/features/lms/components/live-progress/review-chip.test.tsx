import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { AnswerPayload } from "@/domain/quiz/types";
import type { LiveQuestionDigest } from "@/features/lms/api/lms-live-progress-api";
import { packageQuestions, reviewAnswer } from "@/features/lms/components/live-progress/live-answer-review";
import { ReviewChip } from "@/features/lms/components/live-progress/review-chip";

const review = (kind: string, body: Record<string, unknown>, answer: AnswerPayload, answerKey: Record<string, unknown> = {}) =>
  reviewAnswer(packageQuestions([{ number: 4, questionId: "q4", kind, gradingPolicy: "auto", points: 1, body: { title: "Đề câu", ...body }, answerKey } as LiveQuestionDigest])[0], answer);

async function openByHover(chip: HTMLElement) {
  fireEvent.mouseOver(chip);
  return screen.findByRole("tooltip");
}

afterEach(cleanup);

describe("ReviewChip popover per kind", () => {
  it.each([
    ["single_choice", { choices: [{ id: "a", label: "Hà Nội" }, { id: "b", label: "Huế" }] }, { choiceId: "b" }, { correctChoiceId: "a" }, "Em chọn: Huế", "Đáp án đúng: Hà Nội"],
    ["multiple_response", { choices: [{ id: "a", label: "2", correct: true }, { id: "b", label: "3", correct: true }, { id: "c", label: "4" }] }, { choiceIds: ["a", "c"] }, {}, "Em chọn: 2, 4", "Đáp án đúng: 2, 3"],
    ["fill_blank", { textBlanks: [{ id: "x", label: "Sông", correctAnswers: ["Hồng"] }] }, { textResponses: { x: "Mekong" } }, {}, "Em chọn: Mekong", "Đáp án đúng: Hồng"],
    ["numeric", { numericAnswer: { correctValue: 9.8, tolerance: 0.1, unit: "m/s²" } }, { numericValue: "10" }, {}, "Em chọn: 10", "Đáp án đúng: 9.8 m/s² (± 0.1)"],
    ["matching", { matching: [{ id: "p1", prompt: "Chó", response: "Dog" }, { id: "p2", prompt: "Mèo", response: "Cat" }] }, { matchingOrder: ["p2", "p1"] }, {}, "Em chọn: Cat", "Đáp án đúng: Dog"],
    ["sequence", { sequenceItems: [{ id: "s2", label: "Hai" }, { id: "s1", label: "Một" }] }, { sequenceOrder: ["s2", "s1"] }, { order: ["s1", "s2"] }, "Em chọn: Hai → Một", "Đáp án đúng: Một → Hai"],
    ["inline_choice", { inlineBlanks: [{ id: "b", statement: "Mặt trời mọc ở", options: ["Đông", "Tây"], correctOptionId: "Đông" }] }, { inlineSelections: { b: "Tây" } }, {}, "Em chọn: Tây", "Đáp án đúng: Đông"],
  ])("%s shows what the student gave and the key", async (kind, body, answer, key, chosen, correct) => {
    render(<ReviewChip classWrong={{ wrong: 3, answered: 10 }} review={review(kind, body, answer as AnswerPayload, key)} />);
    const tip = await openByHover(screen.getByRole("button", { name: "Câu 4" }));
    expect(tip.textContent).toContain("Câu 4");
    expect(tip.textContent).toContain("cả lớp 3/10 em sai");
    expect(tip.textContent).toContain(chosen);
    expect(tip.textContent).toContain(correct);
  });

  it("hotspot draws the student's point and the correct area on the question image", async () => {
    const hotspot = review("hotspot", {
      hotspotImage: { url: "https://cdn/map.png", width: 800, height: 600 },
      hotspotAreas: [{ id: "a", x: 0.1, y: 0.1, width: 0.2, height: 0.2, correct: true }],
    }, { hotspotPoint: { x: 0.7, y: 0.7 } });
    render(<ReviewChip review={hotspot} />);
    const tip = await openByHover(screen.getByRole("button", { name: "Câu 4" }));
    expect(tip.querySelector("img")?.getAttribute("src")).toBe("https://cdn/map.png");
    expect(tip.querySelectorAll("[data-testid='hotspot-marker']")).toHaveLength(1);
    expect(tip.querySelectorAll("[data-testid='hotspot-review-area']")).toHaveLength(1);
    expect(tip.textContent).toContain("Điểm (70%, 70%) trên ảnh");
  });

  it("opens on a tap, for phones and tablets", async () => {
    render(<ReviewChip review={review("numeric", { numericAnswer: { correctValue: 2 } }, { numericValue: "3" })} />);
    const chip = screen.getByRole("button", { name: "Câu 4" });
    act(() => { fireEvent.touchStart(chip); });
    expect((await screen.findByRole("tooltip")).textContent).toContain("Em chọn: 3");
  });
});
