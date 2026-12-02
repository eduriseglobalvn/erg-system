import { fireEvent, render, screen } from "@testing-library/react";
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
