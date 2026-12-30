import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { MonitorParticipationPanel } from "./monitor-participation-panel";
import type { MonitorView } from "./monitor-view";

const week = (assigned: number, done: number) => ({ assigned, done, good: done, weak: 0 });
const view = {
  rows: [["a", "THCS A", week(10, 9)], ["b", "THCS B", week(10, 5)], ["c", "Chưa giao", week(0, 0)]].map(([id, name, w]) => ({ fullName: name, id, name, week: w })),
  school: null,
  unitWord: "trường",
  week: week(20, 14),
  weekLabels: ["14/12", "21/12"],
  weeks: [week(20, 10), week(20, 14)],
} as unknown as MonitorView;

it("switches one card from weeks to schools, sorts them and opens the one clicked", () => {
  const onPick = vi.fn();
  render(<MonitorParticipationPanel onPick={onPick} view={view} />);
  const bars = () => screen.queryAllByRole("button", { name: /em làm bài/ }).map((bar) => bar.textContent);
  expect(bars()).toEqual([]);
  expect(screen.queryByRole("button", { name: "Thấp nhất" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Theo trường" }));
  // A school nobody was given work in stays out.
  expect(bars()).toEqual(["THCS B50%", "THCS A90%"]);
  expect(screen.getByText("Tuần 21/12 · Vạch đen: trung bình 70%")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Cao nhất" }));
  expect(bars()).toEqual(["THCS A90%", "THCS B50%"]);
  fireEvent.click(screen.getByRole("button", { name: /^THCS A/ }));
  expect(onPick).toHaveBeenCalledWith("a");
});
