import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { SeasonMoment } from "../types";
import Greeting from "./greeting";
import quiz from "./quiz";
import StaffBanner from "./staff-banner";
import StudentBanner from "./student-banner";

const moment: SeasonMoment = { phase: "day", time: "day", phone: false, date: new Date(2031, 0, 3), year: 2031, daysLeft: 1, greeting: "Chúc mừng năm mới 2031" };
const student = { ...moment, name: "Lan", state: "ready" as const, done: 2, total: 5, prevDone: 2, more: false, next: null, title: "Đã nộp 2/5 bài", detail: "", items: [1, 2].map((n) => ({ id: `${n}`, n })) };

afterEach(() => vi.useRealTimers());

it("takes the greeting, the counts and the calendar date from props; evening differs from day", () => {
  const view = render(<StudentBanner {...student} />);
  expect(view.container).toHaveTextContent("Chúc mừng năm mới 2031");
  expect(screen.getByText("Cây mai đã có 2 thiệp, còn 3 cành đang chờ.")).toBeInTheDocument();
  expect(view.container.querySelectorAll('[data-card="done"]')).toHaveLength(2);
  expect(view.container.querySelectorAll('[data-card="waiting"]')).toHaveLength(3);
  const day = view.container.innerHTML;
  view.rerender(<StudentBanner {...student} time="evening" />);
  expect(view.container.innerHTML).not.toBe(day);
  view.unmount();
  render(<StaffBanner {...moment} />);
  expect(screen.getByTestId("san-calendar-day")).toHaveTextContent("3");
});

it("offers the wish button only with onWish", () => {
  const onWish = vi.fn();
  const view = render(<StaffBanner {...moment} />);
  expect(screen.queryByRole("button")).toBeNull();
  view.rerender(<StaffBanner {...moment} onWish={onWish} />);
  fireEvent.click(screen.getByRole("button", { name: "Gửi lời chúc" }));
  expect(onWish).toHaveBeenCalledOnce();
});

it("popup opens and closes", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Image", class { onload?: () => void; set src(_: string) { queueMicrotask(() => this.onload?.()); } });
  const onShown = vi.fn();
  render(<Greeting name="" onShown={onShown} role="student" time="day" year={2031} />);
  await act(() => vi.advanceTimersByTimeAsync(0));
  await act(() => vi.advanceTimersByTimeAsync(700));
  expect(screen.getByRole("dialog")).toHaveTextContent("Năm mới đủ đầy, bạn!");
  fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
  await act(() => vi.advanceTimersByTimeAsync(1500));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(onShown).toHaveBeenCalled();
  vi.unstubAllGlobals();
});

it("rail says how many are answered", () => {
  render(<quiz.Rail answered={3} phone={false} time="day" total={60} />);
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "Đã làm 3 trên 60 câu");
});
