import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { QuestionMarksMatrix, QuestionMarksStrip, wrongCountsByQuestion } from "@/features/lms/components/assignment-progress-marks";

describe("assignment progress marks", () => {
  it("counts wrong answers per question across rows", () => {
    expect(wrongCountsByQuestion(["cw-w", "ww", undefined, "c-pw"])).toEqual([1, 2, 0, 2]);
    expect(wrongCountsByQuestion([])).toEqual([]);
  });

  it("labels every square and outlines the question on screen", () => {
    render(<QuestionMarksStrip current={2} marks="cwp-" />);
    const cells = within(screen.getByRole("group", { name: "Kết quả từng câu" })).getAllByRole("img");
    expect(cells.map((cell) => cell.getAttribute("aria-label"))).toEqual([
      "Câu 1: Đúng",
      "Câu 2: Sai",
      "Câu 3: Chờ chấm (đang xem)",
      "Câu 4: Chưa làm",
    ]);
    expect(cells[0]).toHaveTextContent("✓");
  });

  it("drops glyphs below 14px", () => {
    render(<QuestionMarksStrip marks="cw" size={12} />);
    expect(screen.getAllByRole("img")[0].textContent).toBe("");
  });

  it("the question view sums Số bạn sai under each question", () => {
    render(<QuestionMarksMatrix rows={[{ id: "a", name: "An", marks: "cw" }, { id: "b", name: "Bình", marks: "ww" }, { id: "c", name: "Chi" }]} />);
    expect(screen.getByLabelText("Câu 1: 1 bạn sai")).toHaveTextContent("1");
    expect(screen.getByLabelText("Câu 2: 2 bạn sai")).toHaveTextContent("2");
    expect(screen.queryByText("Chi")).toBeNull();
  });
});
