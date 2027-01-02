import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { PracticePartTile } from "./student-dashboard-practice-view";

const part = { part: 1, questionCount: 20, bestPercent: 80, runsThisWeek: 3, weekXpMax: 3000, weekXpLeft: 1200 };

it("shows the runs of the week and the XP a part still gives, and opens from anywhere on it", () => {
  const onStart = vi.fn();
  const { rerender } = render(<PracticePartTile onStart={onStart} part={part} total={2} />);
  expect(screen.getByText("Còn 1.200/3.000 XP")).toBeTruthy();
  expect(screen.getByText("Tuần này ôn 3 lần · cao nhất 80%")).toBeTruthy();
  expect(screen.getByText("Ôn lại")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Ôn phần 1/2, 20 câu" }));
  expect(onStart).toHaveBeenCalledOnce();
  rerender(<PracticePartTile onStart={onStart} part={{ ...part, bestPercent: 100, weekXpLeft: 0 }} total={2} />);
  expect(screen.getByText("Đủ 3.000 XP")).toBeTruthy();
  rerender(<PracticePartTile onStart={onStart} part={{ ...part, bestPercent: null, runsThisWeek: 0, weekXpLeft: 3000 }} total={2} />);
  expect(screen.getByText("Tuần này chưa ôn")).toBeTruthy();
  expect(screen.getByText("Bắt đầu")).toBeTruthy();
});
