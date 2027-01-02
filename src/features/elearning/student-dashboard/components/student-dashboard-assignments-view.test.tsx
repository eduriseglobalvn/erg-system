import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { noteServerDate } from "@/lib/server-clock";
import { AssignmentsView, filterAssignments } from "@/features/elearning/student-dashboard/components/student-dashboard-assignments-view";
import { viCopy } from "@/features/elearning/student-dashboard/components/student-dashboard-workspace.copy";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";

// Thursday 12/11/2026 16:00 local, so the groups below do not depend on the wall clock.
const NOW = new Date(2026, 10, 12, 16, 0).getTime();
const at = (offsetHours: number) => new Date(NOW + offsetHours * 3_600_000).toISOString();
const make = (id: string, status: StudentDashboardAssignment["status"], extra: Partial<StudentDashboardAssignment> = {}): StudentDashboardAssignment => ({
  id, quizId: `q-${id}`, title: `Bài ${id}`, status, statusLabel: "x", progressRate: null, answeredCount: null, totalQuestions: null,
  score: null, maxScore: null, dueLabel: "", attempts: [], ...extra,
});

const items = [
  make("1", "not_started", { dueAt: at(30), xpReward: 40 }),
  make("2", "in_progress", { dueAt: at(2), xpReward: 50, answeredCount: 12, totalQuestions: 20, subjectLabel: "Toán" }),
  make("3", "overdue", { dueAt: at(-60), closed: true, subjectLabel: "KHTN" }),
  make("4", "submitted", { score: 95, maxScore: 100, correctCount: 19, totalQuestions: 20, onTime: true, minutesBeforeDue: 5760, subjectLabel: "Tiếng Anh" }),
];

describe("AssignmentsView", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(NOW); });
  afterEach(() => vi.useRealTimers());

  it("splits assignments into todo / submitted / overdue", () => {
    expect(filterAssignments(items, "todo").map((a) => a.id)).toEqual(["1", "2", "4"]);
    expect(filterAssignments(items, "submitted").map((a) => a.id)).toEqual(["4"]);
    expect(filterAssignments(items, "overdue").map((a) => a.id)).toEqual(["3"]);
  });

  it("todo keeps submitted practice (redo any time) but not a submitted test or a closed one", () => {
    const more = [...items, make("5", "submitted", { kind: "PRACTICE" }), make("6", "submitted", { kind: "TEST" }), make("7", "submitted", { closed: true })];
    expect(filterAssignments(more, "todo").map((a) => a.id)).toEqual(["1", "2", "4", "5"]);
    expect(filterAssignments(more, "submitted").map((a) => a.id)).toEqual(["4", "5", "6", "7"]);
  });

  it("todo: resume card owns the single contained button and its work is not repeated as a row", () => {
    const { container } = render(<AssignmentsView assignments={items} copy={viCopy} onOpenAssignment={vi.fn()} />);
    expect(container.querySelectorAll(".MuiButton-contained")).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Làm tiếp" }).map((b) => b.classList.contains("MuiButton-contained"))).toEqual([true]);
    expect(screen.getByText(/ĐANG LÀM DỞ|Đang làm dở/i)).toBeTruthy();
    expect([...container.querySelectorAll("[data-design=todo-row]")].map((row) => row.textContent?.slice(0, 5))).toEqual(["Bài 1", "Bài 4"]);
    // the tab badge counts work still owed, not the handed-in practice kept for redoing
    expect(screen.getByRole("tab", { name: /Cần làm/ }).textContent).toContain("2");
    expect(screen.getByText(/làm xong nhận tới \+90 XP/)).toBeTruthy();
  });

  it("todo without a started assignment still has exactly one contained button", () => {
    const { container } = render(<AssignmentsView assignments={[items[0]]} copy={viCopy} onOpenAssignment={vi.fn()} />);
    expect(container.querySelectorAll(".MuiButton-contained")).toHaveLength(1);
  });

  it.each(["todo", "submitted", "overdue"] as const)("keeps Kiểm tra apart from Luyện tập and above it (%s)", (tab) => {
    const status = { todo: "not_started", submitted: "submitted", overdue: "overdue" } as const;
    const dueAt = at(tab === "overdue" ? -5 : 2);
    // The practice is due first and comes first from the server; the test still leads.
    const mixed = [make("P", status[tab], { dueAt, kind: "PRACTICE" }), make("T", status[tab], { dueAt: at(tab === "overdue" ? -2 : 90), kind: "TEST" })];
    const { container } = render(<AssignmentsView assignments={mixed} copy={viCopy} initialFilter={tab} onOpenAssignment={vi.fn()} />);
    const sections = [...container.querySelectorAll("[data-design^=kind-]")];
    expect(sections.map((section) => section.getAttribute("data-design"))).toEqual(["kind-test", "kind-practice"]);
    expect(sections.map((section) => [/Bài T/.test(section.textContent ?? ""), /Bài P/.test(section.textContent ?? "")])).toEqual([[true, false], [false, true]]);
  });

  it("submitted: banded score and before-due label, no contained button", () => {
    const { container } = render(<AssignmentsView assignments={items} copy={viCopy} initialFilter="submitted" onOpenAssignment={vi.fn()} />);
    expect(container.querySelectorAll(".MuiButton-contained")).toHaveLength(0);
    expect(screen.getByText("Trước hạn 4 ngày")).toBeTruthy();
    expect(screen.getAllByText("9,5").length).toBeGreaterThan(0);
    // training: redo freely (owner rule 02/12/2026)
    expect(screen.getByRole("button", { name: "Làm lại" })).toBeTruthy();
  });

  it("submitted Kiểm tra: no redo, only a review", () => {
    render(<AssignmentsView assignments={[{ ...items[3], kind: "TEST" }]} copy={viCopy} initialFilter="submitted" onOpenAssignment={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Xem lại bài làm" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Làm lại" })).toBeNull();
  });

  it("Kiểm tra not started: marked Kiểm tra and opened with 'Bắt đầu làm bài'", () => {
    render(<AssignmentsView assignments={[make("kt", "not_started", { dueAt: at(30), kind: "TEST" })]} copy={viCopy} onOpenAssignment={vi.fn()} />);
    expect(screen.getAllByText("Kiểm tra").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: "Bắt đầu làm bài" }).length).toBeGreaterThan(0);
  });

  it("Luyện tập with several hand-ins: counts the best, shows the latest, offers a redo", () => {
    const practice = make("lt", "submitted", { kind: "PRACTICE", attemptCount: 3, bestScorePercent: 90, score: 7, maxScore: 10 });
    render(<AssignmentsView assignments={[practice]} copy={viCopy} initialFilter="submitted" onOpenAssignment={vi.fn()} />);
    expect(screen.getByText("Cao nhất 9 · Gần nhất 7")).toBeTruthy();
    expect(screen.getByText("Đã làm 3 lần")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Làm lại" })).toBeTruthy();
  });

  it("Luyện tập with one hand-in shows the raw score, not 'Cao nhất · Gần nhất' of the same attempt", () => {
    const once = make("lt1", "submitted", { kind: "PRACTICE", attemptCount: 1, bestScorePercent: 69, score: 60, maxScore: 87 });
    render(<AssignmentsView assignments={[once]} copy={viCopy} initialFilter="submitted" onOpenAssignment={vi.fn()} />);
    expect(screen.queryByText(/Cao nhất/)).toBeNull();
    expect(screen.getAllByText("60/87 điểm").length).toBeGreaterThan(0);
  });

  // Old data: a Kiểm tra handed in several times before the one-attempt rule. `score` is the latest hand-in.
  for (const mobile of [false, true]) {
    it(`old Kiểm tra with several hand-ins shows the latest score and no redo (${mobile ? "mobile" : "web"})`, () => {
      const old = make("old", "submitted", { kind: "TEST", attemptCount: 3, bestScorePercent: 90, score: 6, maxScore: 10, attempts: [] });
      render(<AssignmentsView assignments={[old]} copy={viCopy} initialFilter="submitted" mobile={mobile} onOpenAssignment={vi.fn()} />);
      expect(screen.getAllByText("6").length).toBeGreaterThan(0);
      expect(screen.queryByText("9")).toBeNull();
      expect(screen.queryByText(/Cao nhất/)).toBeNull();
      expect(screen.queryByText("Làm lại")).toBeNull();
      expect(screen.getAllByText("Xem lại bài làm").length).toBeGreaterThan(0);
    });
  }

  it("shows when a scheduled assignment opens and does not let it start", () => {
    const scheduled = make("9", "not_started", { startAt: at(3), dueAt: at(30) });
    render(<AssignmentsView assignments={[scheduled]} copy={viCopy} onOpenAssignment={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Mở lúc 19:00 12/11/2026" })).toBeDisabled();
  });

  it("lets a test start by the server's clock when the student's device runs slow", () => {
    const test = make("9", "not_started", { kind: "TEST", startAt: at(0.05), dueAt: at(30) });
    render(<AssignmentsView assignments={[test]} copy={viCopy} onOpenAssignment={vi.fn()} />);
    expect(screen.getByRole("button", { name: /^Mở lúc/ })).toBeDisabled();
    act(() => noteServerDate(at(0.05)));
    expect(screen.queryByRole("button", { name: /^Mở lúc/ })).toBeNull();
    const start = screen.getAllByRole("button").find((button) => button.closest("[class*=MuiButton-contained]"));
    expect(start).toBeEnabled();
    act(() => noteServerDate(at(0)));
  });

  it("overdue: closed work offers Hỏi thầy cô, not Nộp muộn", () => {
    const onAsk = vi.fn();
    render(<AssignmentsView assignments={items} copy={viCopy} initialFilter="overdue" onAskTeacher={onAsk} onOpenAssignment={vi.fn()} />);
    expect(screen.getByText("1 bài đã quá hạn")).toBeTruthy();
    expect(screen.getByText("Đã đóng")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Hỏi thầy cô" }));
    expect(onAsk).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Nộp muộn" })).toBeNull();
  });

  it("mobile hides the resumed work from the list and uses the short copy", () => {
    render(<AssignmentsView assignments={items} copy={viCopy} mobile onOpenAssignment={vi.fn()} />);
    expect(screen.queryByText("Hạn nộp")).toBeNull();
    expect(screen.getByText("Sắp hết hạn")).toBeTruthy();
    expect(screen.queryByText("HÔM NAY")).toBeNull();
  });

  it("offers an outlined 'Xem thêm bài' only while the backend holds more", () => {
    const onLoadMore = vi.fn();
    const { container, rerender } = render(<AssignmentsView assignments={items} copy={viCopy} hasMore initialFilter="submitted" onLoadMore={onLoadMore} onOpenAssignment={vi.fn()} />);
    const more = screen.getByRole("button", { name: "Xem thêm bài" });
    expect(more.classList.contains("MuiButton-outlined")).toBe(true);
    expect(container.querySelectorAll(".MuiButton-contained")).toHaveLength(0);
    fireEvent.click(more);
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    rerender(<AssignmentsView assignments={items} copy={viCopy} hasMore={false} initialFilter="submitted" onLoadMore={onLoadMore} onOpenAssignment={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Xem thêm bài" })).toBeNull();
  });

  it("shows an honest empty state", () => {
    render(<AssignmentsView assignments={[]} copy={viCopy} onOpenAssignment={vi.fn()} />);
    expect(screen.getByText("Chưa có bài trong mục này")).toBeTruthy();
  });
});
