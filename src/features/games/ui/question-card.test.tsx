import { fireEvent, render, screen } from "@testing-library/react";
import { act } from "react";
import { describe, expect, it, vi } from "vitest";

import type { Question } from "@/domain/quiz/types";
import { QuestionCard } from "@/features/games/ui/question-card";

const question = {
  id: "q1", kind: "true_false", title: "Byte lớn hơn bit?", points: 1,
  choices: [{ id: "t", label: "Đúng", correct: true }, { id: "f", label: "Sai", correct: false }],
  feedback: { correct: "", incorrect: "", partial: "" },
} as unknown as Question;

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }));

const copy = { START: { title: "Xuất phát", hint: "Mỗi game tự ghi gợi ý" } };

describe("a game question in the homework player", () => {
  it("checks with Kết quả, not with the first tap, and moves on by hand", () => {
    const onSubmit = vi.fn();
    const onNext = vi.fn();
    const props = { kind: "START" as const, copy, total: 3, question, locked: false, onSubmit, onNext };
    const { rerender } = render(<QuestionCard {...props} marks={[]} outcome={null} />);
    expect(screen.queryByRole("button", { name: "Thoát" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Xuất phát" })).toBeInTheDocument();
    expect(screen.getByText("Mỗi game tự ghi gợi ý")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Kết quả" })).toBeDisabled();

    fireEvent.keyDown(window, { key: "1" });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Kết quả" }));
    expect(onSubmit).toHaveBeenCalledWith({ choiceId: "t" });

    const outcome = { correct: true, known: true, solution: "" };
    rerender(<QuestionCard {...props} marks={[true]} outcome={outcome} />);
    expect(screen.getByText("Câu 1/3")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Câu tiếp" }));
    expect(onNext).toHaveBeenCalledTimes(1);

    // The last one goes back to the climb, by button or by the right arrow.
    rerender(<QuestionCard {...props} marks={[true, false, true]} outcome={outcome} />);
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(onNext).toHaveBeenCalledTimes(3);
  });

  it("at game pace sends a one-tap answer at once and leaves a wrong one by itself", () => {
    vi.useFakeTimers();
    const onSubmit = vi.fn();
    const onNext = vi.fn();
    const props = { kind: "START" as const, copy, total: 1, question, locked: false, onSubmit, onNext, quick: true };
    const { rerender } = render(<QuestionCard {...props} marks={[]} outcome={null} />);
    fireEvent.keyDown(window, { key: "2" });
    expect(onSubmit).toHaveBeenCalledWith({ choiceId: "f" });

    rerender(<QuestionCard {...props} marks={[false]} outcome={{ correct: false, known: true, solution: "" }} />);
    expect(onNext).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(2500); });
    expect(onNext).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("waits with moving on until the teacher lets the game go on", () => {
    vi.useFakeTimers();
    const onNext = vi.fn();
    const props = { kind: "START" as const, copy, total: 1, question, marks: [false], outcome: { correct: false, known: true, solution: "" }, onSubmit: vi.fn(), onNext, quick: true };
    const { rerender } = render(<QuestionCard {...props} locked />);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(onNext).not.toHaveBeenCalled();
    rerender(<QuestionCard {...props} locked={false} />);
    act(() => { vi.advanceTimersByTime(2500); });
    expect(onNext).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("leaves the keyboard to an alert that is already up", () => {
    const props = { kind: "START" as const, copy, total: 1, question, marks: [], outcome: null, locked: false, onSubmit: vi.fn(), onNext: vi.fn() };
    const alert = <div role="alertdialog"><input aria-label="Mã" /></div>;
    const { rerender } = render(<>{alert}</>);
    const field = screen.getByRole("textbox", { name: "Mã" });
    field.focus();
    rerender(<>{alert}<QuestionCard {...props} /></>);
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(document.activeElement).toBe(field);
  });
});
