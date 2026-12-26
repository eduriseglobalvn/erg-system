import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { period, week } from "../test/class-log-test-data";
import { curriculumChoicesOf, TeacherWeekPanel } from "./teacher-week-panel";

const api = vi.hoisted(() => ({ loadTeacherWeek: vi.fn(), updateLessonLogEntry: vi.fn(), confirmLessonLogWeek: vi.fn(), requestLessonLogReopen: vi.fn() }));
vi.mock("../api/class-log-api", () => api);
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <TeacherWeekPanel onCurriculum={vi.fn()} onWeek={vi.fn()} weekStart="2026-11-09" />
    </QueryClientProvider>,
  );
}

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); });

describe("teacher week panel", () => {
  it("shows the pending count on the confirm button and locks it at zero", async () => {
    api.loadTeacherWeek.mockResolvedValue(week([period()], { taught: 10, confirmed: 8, pending: 2 }));
    const first = renderPanel();
    expect(await screen.findByRole("button", { name: "Xác nhận 2 tiết" })).toBeEnabled();
    first.unmount();

    api.loadTeacherWeek.mockResolvedValue(week([period()], { taught: 10, confirmed: 10, pending: 0 }));
    renderPanel();
    expect(await screen.findByRole("button", { name: "Xác nhận 0 tiết" })).toBeDisabled();
  });

  it("locks a week Phòng đào tạo confirmed and sends the request to edit it", async () => {
    const approval = { schoolId: "s1", schoolName: "THCS A", locked: true, reopenRequested: false, events: [{ id: "1", action: "APPROVED", actorName: "Trưởng phòng A", note: null, at: "2026-11-13T09:00:00Z" }] };
    api.loadTeacherWeek.mockResolvedValue({ ...week([period({ locked: true, status: "CONFIRMED" })]), approvals: [approval] });
    api.requestLessonLogReopen.mockResolvedValue(approval);
    renderPanel();
    expect(await screen.findByText(/Trưởng phòng A đã xác nhận sổ đầu bài tại trường THCS A.*Sổ đã khoá/)).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /Nhận xét/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Xin sửa sổ" }));
    expect(screen.getByRole("button", { name: "Gửi yêu cầu" })).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: "Lý do" }), { target: { value: "Ghi nhầm" } });
    fireEvent.click(screen.getByRole("button", { name: "Gửi yêu cầu" }));
    await waitFor(() => expect(api.requestLessonLogReopen.mock.calls[0]?.[0]).toEqual({ weekStart: "2026-11-09", schoolId: "s1", reason: "Ghi nhầm" }));
  });

  it("asks before confirming the whole week (BUG-113)", async () => {
    api.loadTeacherWeek.mockResolvedValue(week([period()], { taught: 10, confirmed: 8, pending: 2 }));
    api.confirmLessonLogWeek.mockResolvedValue(undefined);
    renderPanel();
    fireEvent.click(await screen.findByRole("button", { name: "Xác nhận 2 tiết" }));
    expect(await screen.findByText("Xác nhận 2 tiết đã dạy trong tuần?")).toBeInTheDocument();
    expect(api.confirmLessonLogWeek).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
    await waitFor(() => expect(api.confirmLessonLogWeek).toHaveBeenCalledTimes(1));
  });

  it("flags a lagging period with the wording and falls back when the lesson is missing", async () => {
    api.loadTeacherWeek.mockResolvedValue(week([period({ ppctPeriod: 10, actualPeriod: 8, lessonTitle: null })], { taught: 1, confirmed: 0, pending: 1 }));
    renderPanel();
    expect(await screen.findByText("Chậm 2 tiết so với PPCT")).toBeInTheDocument();
    expect(screen.getByText("Chưa có trong KCT")).toBeInTheDocument();
  });

  it("autosaves a comment once, 600 ms after the last key, with the version it was read at", async () => {
    api.loadTeacherWeek.mockResolvedValue(week([period({ version: 3 })], { taught: 1, confirmed: 0, pending: 1 }));
    api.updateLessonLogEntry.mockResolvedValue(period({ version: 4, comment: "Tốt" }));
    renderPanel();
    const input = await screen.findByLabelText("Nhận xét · 6A1 · tiết 1");
    fireEvent.change(input, { target: { value: "Tố" } });
    await act(() => vi.advanceTimersByTimeAsync(300));
    fireEvent.change(input, { target: { value: "Tốt" } });
    await act(() => vi.advanceTimersByTimeAsync(450));
    expect(api.updateLessonLogEntry).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(300));
    await waitFor(() => expect(api.updateLessonLogEntry).toHaveBeenCalledTimes(1));
    expect(api.updateLessonLogEntry).toHaveBeenCalledWith(expect.objectContaining({ eventId: "e1", actualPeriod: 10, comment: "Tốt", expectedVersion: 3 }));
  });

  it("changes the lesson title and the lag note once the new actual period is saved", async () => {
    api.loadTeacherWeek.mockResolvedValue(week([period({ lessonTitle: "Bài 7" })], { taught: 1, confirmed: 0, pending: 1 }));
    api.updateLessonLogEntry.mockResolvedValue(period({ actualPeriod: 8, lessonTitle: "Bài 5", version: 1 }));
    renderPanel();
    expect(await screen.findByText("Bài 7")).toBeInTheDocument();
    // The save invalidates the week, so the refetch must already return the saved period.
    api.loadTeacherWeek.mockResolvedValue(week([period({ actualPeriod: 8, lessonTitle: "Bài 5", version: 1 })], { taught: 1, confirmed: 0, pending: 1 }));
    fireEvent.mouseDown(screen.getByRole("combobox", { name: /Tiết thực tế/ }));
    fireEvent.click(await screen.findByRole("option", { name: "8" }));
    await act(() => vi.advanceTimersByTimeAsync(700));
    expect(await screen.findByText("Bài 5")).toBeInTheDocument();
    expect(screen.getByText("Chậm 2 tiết so với PPCT")).toBeInTheDocument();
  });
  it("caps the actual-period options at the KCT size when the subject has one", async () => {
    api.loadTeacherWeek.mockResolvedValue(week([period({ curriculumPeriodCount: 12 })], { taught: 1, confirmed: 0, pending: 1 }));
    renderPanel();
    fireEvent.mouseDown(await screen.findByRole("combobox", { name: /Tiết thực tế/ }));
    expect(await screen.findByRole("option", { name: "12" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "13" })).toBeNull();
  });

  it("adds a second lesson to a period and saves both in one request", async () => {
    api.loadTeacherWeek.mockResolvedValue(week([period({ curriculumPeriodCount: 12 })], { taught: 1, confirmed: 0, pending: 1 }));
    api.updateLessonLogEntry.mockResolvedValue(period({ extraPeriods: [11], lessonTitle: "Bài 7; Bài 8", version: 1, curriculumPeriodCount: 12 }));
    renderPanel();
    fireEvent.mouseDown(await screen.findByRole("combobox", { name: /Tiết thực tế/ }));
    fireEvent.click(await screen.findByRole("option", { name: "11" }));
    await act(() => vi.advanceTimersByTimeAsync(700));
    await waitFor(() => expect(api.updateLessonLogEntry).toHaveBeenCalledTimes(1));
    expect(api.updateLessonLogEntry).toHaveBeenCalledWith(expect.objectContaining({ actualPeriod: 10, extraPeriods: [11] }));
    // the only lesson of a period cannot be unticked
    expect(api.updateLessonLogEntry).not.toHaveBeenCalledWith(expect.objectContaining({ extraPeriods: [] }));
  });

  it("shows a back-filled period as not owed instead of waiting", async () => {
    api.loadTeacherWeek.mockResolvedValue(week([period({ backfilled: true })], { taught: 0, confirmed: 0, pending: 0 }));
    renderPanel();
    expect(await screen.findByText("Nhập bù · không tính nợ")).toBeInTheDocument();
    expect(screen.queryByText("Chờ xác nhận")).toBeNull();
  });

  it("has nothing to confirm in a week whose periods are all upcoming: a period is confirmed after it was taught", async () => {
    api.loadTeacherWeek.mockResolvedValue(week([period({ happened: false })], { taught: 0, confirmed: 0, pending: 0 }));
    renderPanel();
    expect(await screen.findByRole("button", { name: /Xác nhận/ })).toBeDisabled();
    // The row agrees with the «0 chờ xác nhận» summary: an untaught period is not waiting yet.
    expect(screen.getByText("Chưa dạy")).toBeInTheDocument();
    expect(screen.queryByText("Chờ xác nhận")).toBeNull();
  });

  it("locks the lesson and the comment until the lesson begins, not until it ends (BUG-124)", async () => {
    api.loadTeacherWeek.mockResolvedValue(week([period({ happened: false, started: false }), period({ periodNo: 2, happened: false })], { taught: 0, confirmed: 0, pending: 0 }));
    renderPanel();
    expect(await screen.findByLabelText("Nhận xét · 6A1 · tiết 1")).toBeDisabled();
    expect(screen.getByRole("combobox", { name: "Tiết thực tế · 6A1 · tiết 1" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByLabelText("Nhận xét · 6A1 · tiết 2")).toBeEnabled();
  });

  it("offers every class the teacher teaches in the curriculum drawer, once each (BUG-114)", () => {
    const choices = curriculumChoicesOf([
      period({ classId: "c7", className: "6/7", periodNo: 1 }),
      period({ classId: "c3", className: "6/3", periodNo: 2 }),
      period({ classId: "c7", className: "6/7", periodNo: 3 }),
    ]);
    expect(choices.map((c) => [c.className, c.focus?.periodNo])).toEqual([["6/3", 2], ["6/7", 3]]);
  });
});
