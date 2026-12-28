import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { period } from "../test/class-log-test-data";
import { LessonReportMatrixPage } from "./lesson-report-matrix-page";

const api = vi.hoisted(() => ({ loadLessonReportMatrix: vi.fn(), remindLessonReport: vi.fn() }));
vi.mock("./lesson-report-api", () => api);
const review = vi.hoisted(() => ({ loadReview: vi.fn(), loadReopenRequests: vi.fn(), approveLessonLogWeek: vi.fn(), reopenLessonLogWeek: vi.fn(), declineLessonLogReopen: vi.fn(), loadReviewChanges: vi.fn() }));
const auth = vi.hoisted(() => ({ permissions: ["lms.class_log.approve"] as string[] }));
vi.mock("../api/class-log-api", () => review);
vi.mock("@/platform/auth/hooks/use-auth-session", () => ({ useAuthSession: () => ({ session: { permissions: auth.permissions } }) }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("@/features/timekeeping/api/timekeeping-admin-query", () => ({ useTimekeepingSchools: () => ({ data: [{ id: "s1", name: "THCS A" }, { id: "s2", name: "TH B" }] }) }));

const days = ["2026-11-09", "2026-11-10"];
const matrix = {
  weekStart: "2026-11-09", days, stats: { periods: 4, teachers: 2, schools: 1, onTime: 2, late: 0, missing: 2 },
  rows: [
    { teacherId: "t1", teacherName: "Thắm", schoolId: "s1", schoolName: "THCS A", approved: true, cells: [{ date: days[0], state: "ON_TIME", periods: 2 }, { date: days[1], state: "MISSING", periods: 2 }] },
    { teacherId: "t2", teacherName: "Khoa", schoolId: "s1", schoolName: "THCS A", approved: false, cells: [{ date: days[0], state: "NONE", periods: 0 }, { date: days[1], state: "NONE", periods: 0 }] },
  ],
  teachers: [{ teacherId: "t2", teacherName: "Khoa" }, { teacherId: "t1", teacherName: "Thắm" }],
};

beforeEach(() => { vi.clearAllMocks(); review.loadReview.mockResolvedValue([]); api.loadLessonReportMatrix.mockResolvedValue(matrix); api.remindLessonReport.mockResolvedValue(1); review.loadReopenRequests.mockResolvedValue([]); auth.permissions = ["lms.class_log.approve"]; });

function renderPage() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><LessonReportMatrixPage /></QueryClientProvider>);
}

async function pickSchool(name: string) {
  fireEvent.mouseDown(screen.getAllByRole("combobox")[0]!);
  fireEvent.click(await screen.findByRole("option", { name }));
}

async function openMatrix() {
  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: "Theo dõi" }));
}

describe("lesson report matrix page", () => {
  it("shows the kpis and one «Nhắc N giáo viên» for the teachers with a missing day", async () => {
    await openMatrix();
    expect(await screen.findByRole("button", { name: "Nhắc 1 giáo viên" })).toBeEnabled();
    expect(screen.getByText("Đã xác nhận")).toBeInTheDocument();
    expect(screen.getByText("2 giáo viên · 1 trường")).toBeInTheDocument();
    expect(screen.getByText("2 / 4 buổi")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Nhắc 1 giáo viên" }));
    await waitFor(() => expect(api.remindLessonReport).toHaveBeenCalledWith(["t1"]));
  });

  it("opens the cell panel with the overdue note and a personal reminder", async () => {
    await openMatrix();
    fireEvent.click(await screen.findByRole("button", { name: /Thắm · Thứ 3 10\/11 · Chưa ghi sổ/ }));
    expect(screen.getByText(/2 tiết chưa xác nhận · Quá hạn/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Nhắc riêng" }));
    await waitFor(() => expect(api.remindLessonReport).toHaveBeenCalledWith(["t1"]));
  });

  const approval = { schoolId: "s1", schoolName: "THCS A", locked: false, reopenRequested: false, events: [] };
  const event = (id: string, action: string, note: string | null = null) => ({ id, action, actorName: "Trưởng phòng A", note, at: "2026-11-13T09:00:00Z" });
  const done = { teacherId: "t1", teacherName: "Thắm", upcoming: 0, stats: { taught: 1, confirmed: 1, pending: 0 }, periods: [period({ comment: "Lớp ngoan", status: "CONFIRMED" })], approval };
  const owing = { ...done, teacherId: "t2", teacherName: "Khoa", stats: { taught: 1, confirmed: 0, pending: 1 }, periods: [period({ eventId: "e2" })] };

  const students = (from: number, count: number) => Array.from({ length: count }, (_, i) => ({ studentId: `h${from + i}`, shortName: `HS${from + i}` }));

  it("shows a school as one table with the teacher of each period, and a teacher across every school", async () => {
    const shared = period({ eventId: "e3", date: "2026-11-10", className: "7B" });
    review.loadReview.mockImplementation(({ teacherId }: { teacherId: string }) => Promise.resolve(teacherId
      ? [{ ...done, periods: [...done.periods, shared] }, { ...owing, teacherId: "t1", teacherName: "Thắm", approval: { ...approval, schoolId: "s2", schoolName: "TH B" } }]
      : [{ ...done, periods: [...done.periods, shared] }, { ...owing, periods: [...owing.periods, shared] }]));
    review.approveLessonLogWeek.mockResolvedValue({ ...approval, locked: true });
    renderPage();
    await pickSchool("THCS A");
    const table = within(await screen.findByRole("table", { name: "Nội dung sổ đầu bài" }));
    expect(review.loadReview).toHaveBeenLastCalledWith(expect.objectContaining({ schoolId: "s1", teacherId: "" }), expect.anything());
    expect(table.getByRole("columnheader", { name: "Giáo viên" })).toBeInTheDocument();
    expect(table.queryByRole("columnheader", { name: "Trường" })).not.toBeInTheDocument();
    expect(table.getAllByRole("row")).toHaveLength(4); // a header and three periods: the shared one is not repeated
    expect(table.getByText("Lớp ngoan")).toBeInTheDocument();
    expect(screen.getByText("1/3 tiết đã ghi sổ")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Xác nhận sổ" })).not.toBeInTheDocument();

    fireEvent.click(table.getAllByRole("button", { name: "Thắm" })[0]!);
    expect(await screen.findByRole("columnheader", { name: "Trường" })).toBeInTheDocument();
    expect(review.loadReview).toHaveBeenLastCalledWith(expect.objectContaining({ schoolId: "", teacherId: "t1" }), expect.anything());
    const other = within(screen.getByRole("region", { name: "Sổ tại TH B" }));
    expect(other.queryByRole("button", { name: "Xác nhận sổ" })).not.toBeInTheDocument();
    fireEvent.click(other.getByRole("button", { name: "Nhắc giáo viên" }));
    await waitFor(() => expect(api.remindLessonReport).toHaveBeenCalledWith(["t1"]));
    fireEvent.click(within(screen.getByRole("region", { name: "Sổ tại THCS A" })).getByRole("button", { name: "Xác nhận sổ" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Xác nhận sổ" }));
    await waitFor(() => expect(review.approveLessonLogWeek).toHaveBeenCalledWith(expect.objectContaining({ schoolId: "s1", teacherId: "t1" })));

    // clearing the teacher goes back to the school that was read before
    fireEvent.mouseDown(screen.getAllByRole("combobox")[1]!);
    fireEvent.click(await screen.findByRole("option", { name: "Tất cả giáo viên" }));
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sổ đầu bài · THCS A"));
  });

  it("shows every school and every teacher in one table, a page of 100 periods at a time", async () => {
    const row = matrix.rows[0]!;
    api.loadLessonReportMatrix.mockResolvedValue({ ...matrix, rows: [...matrix.rows, { ...row, schoolId: "s2", schoolName: "TH B" }] });
    review.loadReview.mockImplementation(({ schoolId }: { schoolId: string }) => Promise.resolve(schoolId === "s2"
      ? [{ ...owing, approval: { ...approval, schoolId: "s2", schoolName: "TH B" }, periods: Array.from({ length: 100 }, (_, i) => period({ eventId: `b${i}`, date: "2026-11-10" })) }]
      : [done]));
    renderPage();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sổ đầu bài · Tất cả trường");
    expect(await screen.findByText("1–100 / 101 tiết")).toBeInTheDocument();
    const table = within(screen.getByRole("table", { name: "Nội dung sổ đầu bài" }));
    expect(table.getByRole("columnheader", { name: "Trường" })).toBeInTheDocument();
    expect(table.getByRole("columnheader", { name: "Giáo viên" })).toBeInTheDocument();
    expect(table.getByText("THCS A")).toBeInTheDocument();
    expect(table.getAllByText("TH B")).toHaveLength(99);
    expect(screen.getByText("1/101 tiết đã ghi sổ")).toBeInTheDocument();
    expect(review.loadReview.mock.calls.every(([key]) => key.schoolId)).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Trang sau" }));
    expect(table.getAllByRole("row")).toHaveLength(2);
  });

  it("names three absent students and keeps the rest in a popup", async () => {
    const absentees = students(1, 10).map((s, i) => ({ ...s, excused: i < 5 }));
    review.loadReview.mockResolvedValue([{ ...done, periods: [period({ absentees, lateStudents: students(11, 3) })] }]);
    renderPage();
    const names = await screen.findByRole("button", { name: /HS1 \(P\), HS2 \(P\), HS3 \(P\) … \+10 em/ });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    fireEvent.mouseOver(names);
    const popup = await screen.findByRole("tooltip");
    expect(popup).toHaveTextContent("Vắng 10 · Đi trễ 3");
    expect(popup).toHaveTextContent("Không phép (5): HS6, HS7, HS8, HS9, HS10");
    expect(popup).toHaveTextContent("Đi trễ (3): HS11, HS12, HS13");
  });

  it("opens a request to edit from the banner and reopens the locked week with a note", async () => {
    review.loadReopenRequests.mockResolvedValue([{ teacherId: "t1", teacherName: "Thắm", schoolId: "s1", schoolName: "THCS A", weekStart: "2026-11-09", reason: "Ghi nhầm", at: "2026-11-13T09:00:00Z" }]);
    review.loadReview.mockResolvedValue([{ ...done, approval: { ...approval, locked: true, reopenRequested: true, events: [event("1", "APPROVED"), event("2", "REOPEN_REQUESTED", "Ghi nhầm")] } }]);
    review.reopenLessonLogWeek.mockResolvedValue(approval);
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Xem sổ" }));
    expect(await screen.findByText(/^Trưởng phòng A đã xác nhận sổ đầu bài của giáo viên Thắm tại trường THCS A, tuần 09–13\/11, lúc/)).toBeInTheDocument();
    expect(review.loadReview).toHaveBeenLastCalledWith({ schoolId: "", teacherId: "t1", weekStart: "2026-11-09" }, expect.anything());
    fireEvent.click(screen.getAllByRole("button", { name: "Mở lại sổ" })[0]!);
    const dialog = within(await screen.findByRole("dialog"));
    fireEvent.change(dialog.getByRole("textbox"), { target: { value: "Sửa đi" } });
    fireEvent.click(dialog.getByRole("button", { name: "Mở lại sổ" }));
    await waitFor(() => expect(review.reopenLessonLogWeek).toHaveBeenCalledWith({ schoolId: "s1", teacherId: "t1", weekStart: "2026-11-09" }, "Sửa đi"));
  });

  it("hides the confirmation from an account without the permission", async () => {
    auth.permissions = ["timekeeping.approve"];
    review.loadReview.mockResolvedValue([done]);
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Thắm" }));
    await screen.findByRole("region", { name: "Sổ tại THCS A" });
    expect(screen.queryByRole("button", { name: "Xác nhận sổ" })).not.toBeInTheDocument();
  });
});
