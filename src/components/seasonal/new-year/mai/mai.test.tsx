import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { SeasonMoment } from "../types";
import Greeting from "./greeting";
import quiz from "./quiz";
import StaffBanner from "./staff-banner";
import StudentBanner, { studentSlots } from "./student-banner";

const moment: SeasonMoment = { phase: "day", time: "day", phone: false, date: new Date(2031, 0, 2), year: 2031, daysLeft: 1, greeting: "Chúc mừng năm mới 2031" };
const student = { ...moment, name: "Lan", state: "ready" as const, done: 2, total: 5, prevDone: 1, more: false, next: null, title: "Đã nộp 2/5 bài", detail: "", items: [] };

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("takes the greeting and counts from props; evening differs from day", async () => {
  vi.stubGlobal("Image", class { onload?: () => void; set src(_: string) { queueMicrotask(() => this.onload?.()); } });
  const view = render(<StudentBanner {...student} />);
  await act(async () => {}); // the art waits for its pictures to decode
  expect(view.container).toHaveTextContent("Chúc mừng năm mới 2031");
  expect(view.container.querySelectorAll('[data-flower="bud"]')).toHaveLength(3);
  expect(view.container.querySelectorAll('[data-flower="new"]')).toHaveLength(1);
  const art = () => [...view.container.querySelectorAll("img")].map((img) => img.getAttribute("src")).join();
  const day = art();
  view.rerender(<StudentBanner {...student} time="evening" />);
  await act(async () => {});
  expect(art()).not.toBe(day);
  expect(studentSlots(10, 20)).toEqual({ slots: 6, open: 5 });
  expect(studentSlots(7, 7)).toEqual({ slots: 6, open: 6 });
  expect(studentSlots(0, 0)).toEqual({ slots: 0, open: 0 });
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
  expect(screen.getByRole("dialog")).toHaveTextContent("Năm mới rạng rỡ, bạn!");
  fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
  await act(() => vi.advanceTimersByTimeAsync(1500));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(onShown).toHaveBeenCalled();
});

it("rail says how many are answered and fills in proportion", () => {
  const view = render(<quiz.Rail answered={30} phone time="day" total={60} />);
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "Đã làm 30 trên 60 câu");
  expect(view.container.querySelectorAll('[data-flower="open"]')).toHaveLength(3);
});
