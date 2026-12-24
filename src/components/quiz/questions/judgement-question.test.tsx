import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { JudgementQuestion } from "@/components/quiz/questions/judgement-question";
import type { Question } from "@/domain/quiz/types";

const question: Question = {
  id: "q-judgement",
  kind: "judgement_matrix",
  title: "Đúng hay sai?",
  points: 2,
  feedback: { correct: "", incorrect: "", partial: "" },
  judgementColumns: [{ id: "c-t", label: "Đúng" }, { id: "c-f", label: "Sai" }],
  judgementRows: [{ id: "r-1", label: "Trái Đất quay" }, { id: "r-2", label: "Mặt Trời quay quanh Trái Đất" }],
};

describe("JudgementQuestion", () => {
  test("one radio group per statement; a pick keeps the other rows' answers", () => {
    const onChange = vi.fn();
    render(<JudgementQuestion question={question} value={{ judgementResponses: { "r-1": "c-t" } }} onChange={onChange} />);

    expect(screen.getAllByRole("radiogroup")).toHaveLength(2);
    expect(screen.getByRole("radio", { name: "Trái Đất quay: Đúng" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("radio", { name: "Mặt Trời quay quanh Trái Đất: Sai" }));
    expect(onChange).toHaveBeenCalledWith({ judgementResponses: { "r-1": "c-t", "r-2": "c-f" } });
  });

  test("locked after submit", () => {
    render(<JudgementQuestion question={question} value={{}} onChange={vi.fn()} submitted />);
    expect(screen.getByRole("radio", { name: "Trái Đất quay: Đúng" })).toBeDisabled();
  });
});

// #457: the review of a finished test names each row right or wrong in words, not by border colour alone.
describe("JudgementQuestion review", () => {
  const keyed: Question = {
    ...question,
    judgementRows: [
      { id: "r-1", label: "Trái Đất quay", correctColumnId: "c-t" },
      { id: "r-2", label: "Mặt Trời quay quanh Trái Đất", correctColumnId: "c-f" },
      { id: "r-3", label: "Mặt Trăng tự phát sáng", correctColumnId: "c-f" },
    ],
  };
  const row = (name: string) => within(screen.getByRole("radiogroup", { name }));

  test("with the key: a mark per row, and the right column on a wrong or unanswered row", () => {
    render(<JudgementQuestion question={keyed} value={{ judgementResponses: { "r-1": "c-t", "r-2": "c-t" } }} onChange={vi.fn()} submitted reviewMode />);

    expect(row("Trái Đất quay").getByText("Bạn chọn đúng")).toBeTruthy();
    expect(row("Trái Đất quay").queryByText(/Đáp án đúng:/)).toBeNull();
    expect(row("Mặt Trời quay quanh Trái Đất").getByText("Bạn chọn sai")).toBeTruthy();
    expect(row("Mặt Trời quay quanh Trái Đất").getByText("Đáp án đúng: Sai")).toBeTruthy();
    expect(row("Mặt Trăng tự phát sáng").getByText("Chưa chọn")).toBeTruthy();
    expect(row("Mặt Trăng tự phát sáng").getByText("Đáp án đúng: Sai")).toBeTruthy();
    // The cells say it to a screen reader too.
    expect(screen.getByRole("radio", { name: "Mặt Trời quay quanh Trái Đất: Đúng, bạn chọn sai" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Mặt Trời quay quanh Trái Đất: Sai, đáp án đúng" })).toBeTruthy();
  });

  test("the key may come with the graded result instead of the question", () => {
    const result = { questionId: "q-judgement", correct: false, partiallyRight: false, awardedPoints: 0, maxPoints: 2, message: "", correctJudgementResponses: { "r-1": "c-f", "r-2": "c-f" } };
    render(<JudgementQuestion question={question} value={{ judgementResponses: { "r-1": "c-t" } }} onChange={vi.fn()} submitted reviewMode result={result} />);
    expect(row("Trái Đất quay").getByText("Đáp án đúng: Sai")).toBeTruthy();
  });

  test("without a key (test still held): no row reads right or wrong", () => {
    const look = (cell: HTMLElement) => { const { backgroundColor, borderTopColor } = getComputedStyle(cell); return { backgroundColor, borderTopColor }; };
    const value = { judgementResponses: { "r-1": "c-t" } };
    const answering = render(<JudgementQuestion question={question} value={value} onChange={vi.fn()} submitted />);
    const plainPick = look(screen.getByRole("radio", { name: "Trái Đất quay: Đúng" }));
    answering.unmount();
    const wrong = render(<JudgementQuestion question={{ ...keyed, judgementRows: [{ id: "r-1", label: "Trái Đất quay", correctColumnId: "c-f" }] }} value={value} onChange={vi.fn()} submitted reviewMode />);
    const wrongPick = look(screen.getByRole("radio", { name: "Trái Đất quay: Đúng, bạn chọn sai" }));
    wrong.unmount();

    // What a local grade of a keyless question carries: an empty column per row.
    const result = { questionId: "q-judgement", correct: false, partiallyRight: false, awardedPoints: 0, maxPoints: 2, message: "", correctJudgementResponses: { "r-1": "", "r-2": "" } };
    render(<JudgementQuestion question={question} value={value} onChange={vi.fn()} submitted reviewMode result={result} />);

    expect(document.body.textContent).not.toMatch(/Bạn chọn|Chưa chọn|Đáp án đúng/);
    const picked = screen.getByRole("radio", { name: "Trái Đất quay: Đúng" });
    expect(picked).toHaveAttribute("aria-checked", "true");
    // The pick looks as it did while answering, not like a wrong one.
    expect(look(picked)).toEqual(plainPick);
    expect(plainPick.borderTopColor).not.toBe(wrongPick.borderTopColor);
  });
});
