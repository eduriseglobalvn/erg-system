import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import type { Question } from "@/domain/quiz/types";
import { assessQuestionReadiness } from "./question-readiness";
import { JudgementAuthoring } from "./judgement-authoring";

const mk = (columns = ["Đúng", "Sai"], rows = ["Nước sôi ở 100 °C"]): Question =>
  ({
    id: "q", kind: "judgement_matrix", title: "T", points: 1, feedback: { correct: "", incorrect: "", partial: "" },
    judgementColumns: columns.map((label, i) => ({ id: `col-${i + 1}`, label })),
    judgementRows: rows.map((label, i) => ({ id: `row-${i + 1}`, label })),
  }) as Question;

const changes: Question[] = [];
const latest = () => changes[changes.length - 1];
function Harness({ start }: { start: Question }) {
  const [q, setQ] = useState(start);
  return <JudgementAuthoring onChange={(next) => { changes.push(next); setQ(next); }} question={q} />;
}

describe("JudgementAuthoring", () => {
  it("marks the correct column with a radio and becomes ready", () => {
    render(<Harness start={mk()} />);
    expect(assessQuestionReadiness(mk(), { hasQuestionImage: false }).ready).toBe(false);
    fireEvent.click(screen.getByRole("radio", { name: "Nhận định 1 đúng là Sai" }));
    expect(latest().judgementRows?.[0].correctColumnId).toBe("col-2");
    expect(screen.getByRole("radio", { name: "Nhận định 1 đúng là Sai" })).toBeChecked();
    expect(assessQuestionReadiness(latest(), { hasQuestionImage: false }).ready).toBe(true);
  });

  it("switches the labels to Có / Không and back, keeping ids", () => {
    render(<Harness start={mk()} />);
    fireEvent.click(screen.getByRole("button", { name: "Đổi sang Có / Không" }));
    expect(latest().judgementColumns).toEqual([{ id: "col-1", label: "Có" }, { id: "col-2", label: "Không" }]);
    fireEvent.click(screen.getByRole("button", { name: "Đổi sang Đúng / Sai" }));
    expect(latest().judgementColumns?.map((column) => column.label)).toEqual(["Đúng", "Sai"]);
  });

  it("pins the statement column so 3+ columns never scroll it out of view (bug 8)", () => {
    render(<Harness start={mk(["Google", "Microsoft", "Apple"])} />);
    const statement = screen.getByRole("textbox", { name: "Nhận định 1" }).closest("td")!;
    expect(getComputedStyle(statement).position).toBe("sticky");
    expect(getComputedStyle(screen.getByText("Nhận định", { selector: "th" })).position).toBe("sticky");
  });

  it("keeps 2 to 7 columns and clears a pick on a removed column", () => {
    const { unmount } = render(<Harness start={{ ...mk(["A", "B", "C"]), judgementRows: [{ id: "row-1", label: "x", correctColumnId: "col-3" }] }} />);
    fireEvent.click(screen.getByRole("button", { name: "Bớt một cột" }));
    expect(latest().judgementColumns).toHaveLength(2);
    expect(latest().judgementRows?.[0].correctColumnId).toBeUndefined();
    expect(screen.getByRole("button", { name: "Bớt một cột" })).toBeDisabled();
    unmount();
    render(<JudgementAuthoring onChange={vi.fn()} question={mk(["1", "2", "3", "4", "5", "6", "7"])} />);
    expect(screen.getByRole("button", { name: "Thêm một cột" })).toBeDisabled();
  });
});
