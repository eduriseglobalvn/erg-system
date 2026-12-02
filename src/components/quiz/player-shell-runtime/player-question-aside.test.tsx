import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { QuestionCell } from "@/components/quiz/question-navigator";
import { ASIDE_RAIL_QUERY, PlayerQuestionAside } from "@/components/quiz/player-shell-runtime/player-question-aside";

const cells: QuestionCell[] = [
  { index: 0, state: "done", flagged: false, answered: true },
  { index: 1, state: "current", flagged: false },
  { index: 2, state: "todo", flagged: false },
];

function mockWidth(narrow: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({ matches: narrow && query === ASIDE_RAIL_QUERY, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
  });
}

afterEach(() => vi.restoreAllMocks());

describe("PlayerQuestionAside", () => {
  it("shows the full list on a wide screen", () => {
    mockWidth(false);
    render(<PlayerQuestionAside cells={cells} onSelect={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Danh sách câu hỏi" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Danh sách câu hỏi" })).toBeNull();
  });

  it("below 1100px folds into a rail whose toggle opens the list; picking a question closes it", () => {
    mockWidth(true);
    const onSelect = vi.fn();
    render(<PlayerQuestionAside cells={cells} onSelect={onSelect} />);
    const toggle = screen.getByRole("button", { name: "Danh sách câu hỏi" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Danh sách câu hỏi" })).toBeNull();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("button", { name: /^Câu 3,/ }));
    expect(onSelect).toHaveBeenCalledWith(2);
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggle);
    fireEvent.keyDown(screen.getByRole("heading", { name: "Danh sách câu hỏi" }), { key: "Escape" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});
