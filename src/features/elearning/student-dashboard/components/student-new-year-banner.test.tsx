import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { useStudentTheme } from "@/themes/student-theme-store";
import StudentNewYearBanner from "./student-new-year-banner";
import StudentNewYearGoal from "./student-new-year-goal";

// The theme draws; this file checks what it is given.
const given = vi.hoisted(() => ({ props: null as null | import("@/components/seasonal/new-year/types").StudentBannerProps }));
vi.mock("@/components/seasonal/new-year/thuyen/student-banner", () => ({
  default: (props: import("@/components/seasonal/new-year/types").StudentBannerProps) => {
    given.props = props;
    return <h2>{props.title}</h2>;
  },
}));

const items = (count: number, done: number) =>
  Array.from({ length: count }, (_, i) => ({ id: `a${i}`, title: `Bài số ${i + 1}`, subjectLabel: "Toán <b>", dueLabel: "Hạn mai", status: i < done ? "submitted" : "not_started", submittedAt: i < done ? `2026-12-${10 + i}` : undefined }) as StudentDashboardAssignment);
const view = (done: number, total = 6, extra: Partial<Parameters<typeof StudentNewYearBanner>[0]> = {}) => {
  const all = items(total, done);
  return <StudentNewYearBanner accountId="s1" completed={all.slice(0, done)} more={false} name="Trần Minh" open={all.slice(done)} phase="day" state="ready" {...extra} />;
};
const show = async (element: Parameters<typeof render>[0]) => {
  const page = render(element);
  await act(() => vi.dynamicImportSettled());
  return page;
};

describe("New Year on the student portal", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 0, 1, 10));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    sessionStorage.clear();
    localStorage.clear();
  });

  it.each([
    [0, 0, "Chưa có bài được giao", 0],
    [1, 0, "Đã nộp 0/1 bài", 0],
    [1, 1, "Đã nộp 1/1 bài", 1],
    [11, 9, "Đã nộp 9/11 bài", 6],
  ])("%i assigned, %i handed in", async (total, done, title, shown) => {
    await show(view(done, total));
    expect(screen.getByRole("heading").textContent).toBe(title);
    expect(given.props).toMatchObject({ done, total, name: "Minh", year: 2027, greeting: "Chúc mừng năm mới 2027" });
    expect(given.props!.items).toHaveLength(shown);
  });

  it("never claims all done while more is on the server, and stays calm when loading or failed", async () => {
    const page = await show(view(3, 3, { more: true }));
    expect(screen.getByRole("heading").textContent).toBe("Đã nộp 3/3 bài gần nhất");
    expect(given.props!.detail).not.toContain("Đủ bài");
    page.rerender(view(3, 6, { state: "loading" }));
    expect(screen.getByRole("heading").textContent).toBe("Đang xem bài tập");
    page.rerender(view(3, 6, { state: "failed" }));
    expect(screen.getByRole("heading").textContent).toBe("Chưa tải được bài tập");
    expect(given.props).toMatchObject({ done: 0, items: [], next: null });
  });

  it("reports the count of the last visit once, so a hand-in plays once", async () => {
    (await show(view(1))).unmount();
    expect(given.props!.prevDone).toBe(1);
    (await show(view(3))).unmount();
    expect(given.props!.prevDone).toBe(1);
    await show(view(3));
    expect(given.props!.prevDone).toBe(3);
  });

  it("stands in for the default look only, and keeps the choice", () => {
    const theme = renderHook(() => useStudentTheme("s1"));
    expect(theme.result.current.choice).toBe("light");
    act(() => theme.result.current.onNoelLookChange("evening"));
    act(() => theme.result.current.onChange("forest"));
    theme.unmount();
    const again = renderHook(() => useStudentTheme("s1")).result.current;
    expect([again.choice, again.noelLook]).toEqual(["forest", "evening"]);
  });

  it("keeps one goal per account on this device: save, edit, remove, skip", () => {
    const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    const first = render(<StudentNewYearGoal accountId="s1" />);
    fireEvent.click(screen.getByRole("radio", { name: "Nâng điểm trung bình" }));
    click("Lưu");
    first.unmount();
    const again = render(<StudentNewYearGoal accountId="s1" />);
    expect(screen.getByText("Nâng điểm trung bình")).toBeTruthy();
    click("Đổi");
    fireEvent.click(screen.getByRole("radio", { name: "Nộp bài đúng hạn" }));
    click("Lưu");
    expect(screen.getByText("Nộp bài đúng hạn")).toBeTruthy();
    again.unmount();
    render(<StudentNewYearGoal accountId="s2" />).unmount();
    expect(localStorage.getItem("erg.ny-goal.2027.s2")).toBeNull();
    render(<StudentNewYearGoal accountId="s1" />);
    click("Xoá");
    expect(localStorage.getItem("erg.ny-goal.2027.s1")).toBeNull();
    click("Bỏ qua");
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("hides the goal card when storage is blocked", () => {
    const blocked = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    render(<StudentNewYearGoal accountId="s1" />);
    expect(screen.queryByRole("heading")).toBeNull();
    blocked.mockRestore();
  });
});
