import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { PracticePartRow } from "./student-dashboard-practice-view";

const part = { part: 1, questionCount: 20, bestPercent: 80, runsThisWeek: 3, weekXpMax: 3000, weekXpLeft: 1200 };

it("shows the runs of the week and the XP a part still gives", () => {
  const { rerender } = render(<PracticePartRow onStart={vi.fn()} part={part} total={2} />);
  expect(screen.getByText("Còn 1.200 / 3.000 XP tuần này")).toBeTruthy();
  expect(screen.getByText("Đã ôn 3 lần tuần này · cao nhất 80%")).toBeTruthy();
  rerender(<PracticePartRow onStart={vi.fn()} part={{ ...part, bestPercent: 100, weekXpLeft: 0 }} total={2} />);
  expect(screen.getByText("Đã nhận đủ 3.000 XP tuần này. Thứ Hai có XP lại.")).toBeTruthy();
  rerender(<PracticePartRow onStart={vi.fn()} part={{ ...part, bestPercent: null, runsThisWeek: 0, weekXpLeft: 3000 }} total={2} />);
  expect(screen.getByText("Tuần này chưa ôn")).toBeTruthy();
});
