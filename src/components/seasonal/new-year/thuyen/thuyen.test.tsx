import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { thStaffSx } from "@/themes/erg-seasonal-new-year-thuyen";

import Greeting from "./greeting";
import quiz from "./quiz";
import StaffBanner from "./staff-banner";

const greeting = "Còn 2 ngày nữa là đến năm 2028";
const moment = { phase: "countdown", time: "day", phone: false, date: new Date(2027, 11, 30), year: 2028, daysLeft: 2, greeting } as const;

afterEach(() => vi.useRealTimers());

it("writes the greeting it is given and offers the wish only when the account may send", () => {
  const onWish = vi.fn();
  const { rerender } = render(<StaffBanner {...moment} />);
  expect(screen.getByRole("heading").textContent?.replace(/\u00a0/g, " ")).toBe(greeting);
  expect(screen.getByText("Còn 2 thuyền hoa trên đường về bến.")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
  rerender(<StaffBanner {...moment} onWish={onWish} />);
  fireEvent.click(screen.getByRole("button", { name: "Gửi lời chúc" }));
  expect(onWish).toHaveBeenCalledOnce();
});

it("reads the rail as progress", () => {
  render(<quiz.Rail answered={2} phone={false} time="day" total={5} />);
  expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toBe("Đã làm 2 trên 5 câu");
});

it("greets by name, without one too, and closes", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Image", class {
    onload?: () => void;
    set src(_: string) {
      void Promise.resolve().then(() => this.onload?.());
    }
  });
  const onShown = vi.fn();
  render(<Greeting name="" onShown={onShown} role="student" time="day" year={2028} />);
  await act(() => vi.advanceTimersByTimeAsync(0)); // pictures, then the effect that opens it
  await act(() => vi.advanceTimersByTimeAsync(700));
  expect(screen.getByRole("heading").textContent).toBe("Chúc mừng năm mới!");
  expect(onShown).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
  await act(() => vi.advanceTimersByTimeAsync(1000));
  expect(screen.queryByRole("dialog")).toBeNull();
  vi.unstubAllGlobals();
});

it("changes its colours in the evening", () => {
  expect(thStaffSx(false, true).root.bgcolor).not.toBe(thStaffSx(false, false).root.bgcolor);
});
