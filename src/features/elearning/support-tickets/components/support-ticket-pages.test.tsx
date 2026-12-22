import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { LmsTeacherShellContext } from "@/features/lms/components/lms-teacher-shell-context";
import type { LmsTeacherShellController } from "@/features/lms/components/use-lms-teacher-shell-controller";

import { renderWithQuery } from "@/test/fixtures/student-tier-fixtures";
import { AdminSupportTicketsRoute, TeacherSupportTickets } from "./support-ticket-pages";

const api = vi.hoisted(() => ({ createSupportTicket: vi.fn(), loadSupportTickets: vi.fn(), replySupportTicket: vi.fn(), setSupportTicketDone: vi.fn() }));
vi.mock("@/features/elearning/support-tickets/api/support-tickets-api", async (original) => ({ ...(await original<object>()), ...api }));
const board = vi.hoisted(() => ({ loadClassRanks: vi.fn(), loadLeaderboardClasses: vi.fn(), loadStudentRankHistory: vi.fn() }));
vi.mock("@/features/elearning/class-leaderboard/api/class-leaderboard-api", async (original) => ({ ...(await original<object>()), ...board }));

const ticket = (id: string, extra: object = {}) => ({
  assignmentTitle: null, body: `Nội dung ${id}`, className: null, createdAt: "2026-12-17T03:00:00Z", createdByName: "Cô Hạnh",
  handledAt: null, handledByName: null, id, kind: "XP", replies: [], status: "OPEN", studentName: null, ...extra,
});

async function pick(label: string, option: string) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: label }));
  fireEvent.click(await screen.findByRole("option", { name: option }));
}

beforeEach(() => {
  vi.clearAllMocks();
  for (const call of [api.createSupportTicket, api.replySupportTicket, api.setSupportTicketDone]) call.mockResolvedValue({});
});

it("lets a teacher report wrong XP of one student's assignment", async () => {
  api.loadSupportTickets.mockResolvedValue([]);
  board.loadLeaderboardClasses.mockResolvedValue([{ id: "a1", name: "Lớp 7A" }]);
  board.loadClassRanks.mockResolvedValue([{ name: "Minh Anh", studentId: "s1" }]);
  board.loadStudentRankHistory.mockResolvedValue({ changes: [
    { assignmentId: "d1", assignmentTitle: "Unit 4", kind: "SUBMIT" }, { assignmentId: "d1", assignmentTitle: "Unit 4", kind: "REDO" },
    { assignmentId: "attempt-9", assignmentTitle: "Tự ôn phân số", kind: "PRACTICE" },
  ] });
  renderWithQuery(<TeacherSupportTickets />);
  fireEvent.click(await screen.findByRole("button", { name: "Gửi yêu cầu" }));
  expect(screen.queryByRole("combobox", { name: "Lớp" })).toBeNull();
  await pick("Cần hỗ trợ về", "Sai điểm hoặc XP");
  await waitFor(() => expect(board.loadLeaderboardClasses).toHaveBeenCalled());
  await pick("Lớp", "Lớp 7A");
  await waitFor(() => expect(board.loadClassRanks).toHaveBeenCalled());
  await pick("Học sinh", "Minh Anh");
  await waitFor(() => expect(board.loadStudentRankHistory).toHaveBeenCalled());
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Bài" }));
  expect(screen.queryByRole("option", { name: "Tự ôn phân số" })).toBeNull();
  fireEvent.click(await screen.findByRole("option", { name: "Unit 4" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Nội dung" }), { target: { value: " Thiếu 20 XP " } });
  fireEvent.click(screen.getByRole("button", { name: "Gửi" }));
  await waitFor(() => expect(api.createSupportTicket).toHaveBeenCalledWith({ assignmentId: "d1", body: "Thiếu 20 XP", classId: "a1", kind: "XP", studentId: "s1" }));
});

it("offers only the classes of the school picked in the shell, and tells same names apart", async () => {
  api.loadSupportTickets.mockResolvedValue([]);
  board.loadLeaderboardClasses.mockResolvedValue([
    { academicYear: "2025-2026", grade: "4", id: "a1", name: "4/1" }, { academicYear: "2026-2027", grade: "4", id: "a2", name: "4/1" }, { grade: "5", id: "b1", name: "5/4" },
  ]);
  const shell = { classes: [{ id: "a1", schoolId: "s1" }, { id: "a2", schoolId: "s1" }, { id: "b1", schoolId: "s2" }], selectedSchoolId: "s1" } as unknown as LmsTeacherShellController;
  renderWithQuery(<LmsTeacherShellContext.Provider value={shell}><TeacherSupportTickets /></LmsTeacherShellContext.Provider>);
  fireEvent.click(await screen.findByRole("button", { name: "Gửi yêu cầu" }));
  await pick("Cần hỗ trợ về", "Sai điểm hoặc XP");
  await waitFor(() => expect(board.loadLeaderboardClasses).toHaveBeenCalled());
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Lớp" }));
  expect(await screen.findByRole("option", { name: "4/1 · Khối 4 · 2026-2027" })).toBeTruthy();
  expect(screen.getByRole("option", { name: "4/1 · Khối 4 · 2025-2026" })).toBeTruthy();
  expect(screen.queryByRole("option", { name: "5/4" })).toBeNull();
});

it("lets the staff answer and close an open ticket, and hides closed ones by default", async () => {
  api.loadSupportTickets.mockResolvedValue([ticket("t1"), ticket("t2", { status: "DONE" })]);
  renderWithQuery(<AdminSupportTicketsRoute />);
  expect(await screen.findByText("Nội dung t1")).toBeTruthy();
  expect(screen.queryByText("Nội dung t2")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Đánh dấu đã xử lý" }));
  await waitFor(() => expect(api.setSupportTicketDone).toHaveBeenCalledWith("t1", true));
  fireEvent.click(screen.getByRole("button", { name: "Trả lời" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Nội dung" }), { target: { value: "Đã kiểm tra" } });
  fireEvent.click(screen.getByRole("button", { name: "Gửi" }));
  await waitFor(() => expect(api.replySupportTicket).toHaveBeenCalledWith("lcms", "t1", "Đã kiểm tra"));
});
