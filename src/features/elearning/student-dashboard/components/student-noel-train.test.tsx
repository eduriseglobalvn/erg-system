import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { StudentNoelTrain } from "./student-noel-train";

const item = (id: string, extra: object = {}) => ({ id, title: `Bài ${id}`, dueLabel: "Hạn mai", status: "not_started", ...extra }) as StudentDashboardAssignment;
const handedIn = [item("a", { status: "submitted" }), item("b", { status: "submitted" })];

describe("StudentNoelTrain", () => {
  afterEach(() => {
    vi.useRealTimers();
    sessionStorage.clear();
  });

  it("rolls on from the count seen last time and plays the finale once", () => {
    vi.useFakeTimers();
    const lit = () => document.querySelectorAll('[data-done="true"]').length;
    const view = (completed: StudentDashboardAssignment[], open: StudentDashboardAssignment[]) => <StudentNoelTrain more={false} accountId="s1" completed={completed} name="An" open={open} state="ready" />;
    render(view(handedIn, [item("c")])).unmount();
    const all = [...handedIn, item("c", { status: "submitted" })];
    const back = render(view(all, []));
    expect(lit()).toBe(2);
    // Nothing is called "next" while the train still shows the old count.
    expect(screen.queryByText(/^Ga tiếp:/)).toBeNull();
    act(() => vi.advanceTimersByTime(500));
    expect(lit()).toBe(3);
    act(() => vi.advanceTimersByTime(1600));
    expect(screen.getByTestId("noel-finale")).toBeTruthy();
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.queryByTestId("noel-finale")).toBeNull();
    back.unmount();
    render(view(all, []));
    expect(lit()).toBe(3);
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByTestId("noel-finale")).toBeNull();
  });

  it("shows the student's own progress and a stop's assignment when tapped", () => {
    render(<StudentNoelTrain more={false} accountId="s1" completed={handedIn} name="Trần Minh Anh" open={[item("c")]} state="ready" />);
    expect(screen.getByText("Giáng sinh ấm áp nhé, Anh!")).toBeTruthy();
    expect(screen.getByText("Đã nộp 2/3 bài.")).toBeTruthy();
    expect(screen.getByText("Ga tiếp: Bài c (hạn mai)")).toBeTruthy();
    // Handed-in lamps carry a check mark instead of their number.
    expect(screen.getByRole("button", { name: /^Ga 1:/ }).querySelector("svg")).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Ga Noel: Bài c/ }).textContent).toBe("3");
    fireEvent.click(screen.getByRole("button", { name: /^Ga Noel: Bài c/ }));
    expect(screen.getByText("Bài c · Hạn mai")).toBeTruthy();
    // The picked stop takes over the whole line, so it is not cut off behind the progress count.
    expect(screen.queryByText("Đã nộp 2/3 bài.")).toBeNull();
  });

  it("shows no count and no stops while loading or after an error", () => {
    render(<StudentNoelTrain more={false} accountId="s1" completed={[]} name="" open={[]} state="loading" />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByText(/ga đã sáng|Chưa có bài/)).toBeNull();
  });

  it("does not stack steam however often the train is tapped", () => {
    vi.useFakeTimers();
    render(<StudentNoelTrain more={false} accountId="s1" completed={handedIn} mobile name="An" open={[]} state="ready" />);
    const train = screen.getByRole("button", { name: "Kéo còi đoàn tàu" });
    for (let i = 0; i < 20; i++) fireEvent.click(train);
    expect(train.querySelectorAll("[data-puff]")).toHaveLength(3);
    act(() => vi.advanceTimersByTime(2000));
    expect(train.querySelectorAll("[data-puff]")).toHaveLength(0);
  });
});

it("does not call the last loaded assignment Ga Noel while older ones are not loaded", () => {
  render(<StudentNoelTrain accountId="s2" completed={handedIn} more name="An" open={[]} state="ready" />);
  expect(screen.queryByRole("button", { name: /Ga Noel/ })).toBeNull();
  expect(screen.queryByText(/nộp hết bài/)).toBeNull();
});
