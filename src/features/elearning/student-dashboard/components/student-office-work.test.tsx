import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { openInErgExam, type OfficeWork } from "@/features/elearning/student-dashboard/api/office-work-api";
import { AssignmentsView } from "@/features/elearning/student-dashboard/components/student-dashboard-assignments-view";
import { viCopy } from "@/features/elearning/student-dashboard/components/student-dashboard-workspace.copy";
import { officeBlocked, officeScore, officeTab } from "@/features/elearning/student-dashboard/utils/office-work";

vi.mock("@/features/elearning/student-dashboard/api/office-work-api", () => ({ openInErgExam: vi.fn(() => Promise.resolve()) }));

const NOW = Date.now();
const at = (hours: number) => new Date(NOW + hours * 3_600_000).toISOString();
const make = (extra: Partial<OfficeWork> = {}): OfficeWork => ({
  id: "pa_1", title: "Word Project 1", app: "word", kind: "training", teacherName: "Cô Hà", openAt: null, dueAt: at(30), closed: false,
  taskCount: 17, passScore: 700, attemptCount: 0, bestScore: null, latestScore: null, retakeGranted: false, packageVersion: "v1", ...extra,
});
const show = (officeWork: OfficeWork[], initialFilter: "todo" | "submitted" = "todo") =>
  render(<AssignmentsView assignments={[]} copy={viCopy} initialFilter={initialFilter} officeWork={officeWork} onOpenAssignment={vi.fn()} />);

describe("practical Office exams of a student", () => {
  beforeEach(() => { vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"); });
  afterEach(() => { vi.restoreAllMocks(); vi.mocked(openInErgExam).mockClear(); vi.useRealTimers(); });

  it("follows the training and testing rules", () => {
    const training = make({ attemptCount: 2, bestScore: 900, latestScore: 400 });
    const test = make({ kind: "testing", attemptCount: 2, bestScore: 900, latestScore: 400 });
    expect([officeTab(make(), NOW), officeTab(make({ dueAt: at(-1) }), NOW), officeTab(training, NOW), officeTab({ ...test, retakeGranted: true }, NOW)]).toEqual(["todo", "overdue", "submitted", "todo"]);
    expect([officeScore(make()), officeScore(training), officeScore(test)]).toEqual([null, 900, 400]);
    expect([officeBlocked(training, NOW), officeBlocked({ ...test, retakeGranted: true }, NOW)]).toEqual([null, null]);
    expect(officeBlocked(test, NOW)).toMatch(/1 lần/);
    expect(officeBlocked(make({ openAt: at(2) }), NOW)).toMatch(/^Mở lúc/);
    expect(officeBlocked(make({ packageVersion: null }), NOW)).toMatch(/báo giáo viên/);
  });

  it("counts in its tab and calls the app once per press", async () => {
    show([make()]);
    expect(screen.getByRole("tab", { name: /Cần làm/ }).textContent).toContain("1");
    expect(screen.queryByText("Bạn đã làm xong mọi bài được giao.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Làm bài: Word Project 1" }));
    expect(openInErgExam).toHaveBeenCalledExactlyOnceWith("pa_1", "elearning");
    fireEvent.click(await screen.findByRole("button", { name: "Mở lại" }));
    expect(openInErgExam).toHaveBeenCalledTimes(2);
  });

  it("explains how to install when nothing opened, and not when the page lost focus", () => {
    vi.useFakeTimers();
    show([make()]);
    fireEvent.click(screen.getByRole("button", { name: /Làm bài/ }));
    act(() => { vi.advanceTimersByTime(4_100); });
    expect(screen.getByText("Cài ERG Exam để làm bài")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Tải ERG Exam" }).getAttribute("href")).toMatch(/^https:.*\.msi$/);
    fireEvent.click(screen.getByRole("button", { name: "Đã cài, mở app" }));
    expect(openInErgExam).toHaveBeenCalledTimes(2);
    act(() => { window.dispatchEvent(new Event("blur")); vi.advanceTimersByTime(4_100); });
    expect(screen.queryByText("Cài ERG Exam để làm bài")).toBeNull();
    expect(screen.getByText(/Nộp xong, quay lại trang này/)).toBeTruthy();
  });

  it("offers no button on a phone or for a finished test", () => {
    show([make({ kind: "testing", attemptCount: 1, latestScore: 764 })], "submitted");
    expect(screen.getByText("764/1000 · Đạt")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Làm lại/ })).toBeNull();
    expect(screen.queryByText("Câu đúng")).toBeNull();
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (iPhone; CPU iPhone OS 15_8)");
    show([make({ id: "pa_2" })]);
    expect(screen.getByText("Chỉ làm được trên máy tính Windows có cài Office")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Làm bài/ })).toBeNull();
  });
});
