import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { listEmployees } from "@/features/employee-management/api/employee-management-api";
import type { EmployeeList, EmployeeListFilters } from "@/features/employee-management/types/employee-management";
import { TeachingHoursPage } from "./teaching-hours-page";

const viewer = vi.hoisted(() => ({ readOnly: false }));
vi.mock("@/platform/auth/access/my-access", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/platform/auth/access/my-access")>();
  const { moneyReaderAccess: answer } = await import("@/test/fixtures/my-access-fixtures");
  return { ...real, useMyAccess: () => real.createMyAccessView(viewer.readOnly ? answer : null, {}) };
});
vi.mock("@/features/employee-management/api/employee-management-api", async (actual) => ({ ...(await actual<object>()), listEmployees: vi.fn() }));
const page = vi.hoisted(() => ({ search: {} as Record<string, unknown>, update: vi.fn(), periods: vi.fn(), month: { rows: [] } as object }));
// No month sheet has a lesson: the teacher options must not come from one.
vi.mock("../api/teaching-hours-query", async (actual) => ({
  ...(await actual<object>()),
  useTeachingPeriods: (params: object) => {
    page.periods(params);
    return { data: { rows: [{ date: "2026-06-15", teacherName: "GV Có Tiết", teacherId: "a" }], total: 1, page: 0, size: 100 }, isError: false, refetch: vi.fn() };
  },
  useTeachingMonthSheet: () => ({ data: page.month, isError: false, refetch: vi.fn() }),
}));
vi.mock("../../api/timekeeping-admin-query", () => ({ useTimekeepingSchools: () => ({ data: [] }) }));
vi.mock("./use-teaching-search", () => ({ useTeachingSearch: () => ({ search: page.search, update: page.update }) }));

const user = (id: string, fullName: string, status = "ACTIVE", teacherType = "REGULAR") => ({ id, fullName, status, teacherType, email: `${id}@example.test` });
const serve = (users: ReturnType<typeof user>[]) =>
  vi.mocked(listEmployees).mockImplementation(async ({ page, limit }: EmployeeListFilters) => ({ users: users.slice((page - 1) * limit, page * limit), meta: { total: users.length } }) as unknown as EmployeeList);

const renderPage = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><TeachingHoursPage /></QueryClientProvider>);
const filter = (name: string) => screen.getAllByRole("combobox").find((box) => box.closest(".MuiInputBase-root")?.textContent?.startsWith(name))!;
const staff = () => serve([user("a", "An"), user("b", "Bình", "ACTIVE", "VISITING")]);

async function teacherOptions(count: number) {
  renderPage();
  fireEvent.mouseDown(filter("Giáo viên"));
  await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(count));
  return screen.getAllByRole("option").map((option) => option.textContent);
}

describe("TeachingHoursPage teacher filter", () => {
  beforeEach(() => {
    vi.mocked(listEmployees).mockReset();
    page.search = { sheet: "total", year: 2026, role: "MAIN" };
    page.month = { rows: [] };
    page.update.mockReset();
    page.periods.mockReset();
    viewer.readOnly = false;
  });

  it("shows the periods without asking for the staff list when the viewer may not read it", async () => {
    viewer.readOnly = true;
    renderPage();
    expect(await screen.findByText("GV Có Tiết")).toBeInTheDocument();
    await new Promise((resolve) => { setTimeout(resolve, 20); });
    expect(listEmployees).not.toHaveBeenCalled();
  });

  it("asks for the chosen teacher type and lists only its people", async () => {
    staff();
    page.search.teacherType = "VISITING";
    expect(await teacherOptions(2)).toEqual(["Tất cả", "Bình"]);
    expect(page.periods).toHaveBeenLastCalledWith(expect.objectContaining({ teacherType: "VISITING" }));
  });

  it.each([["An", "a", undefined], ["Bình", "b", "b"]])("choosing «Thỉnh giảng» with %s chosen leaves teacher %s → %s", async (name, teacherId, kept) => {
    staff();
    page.search.teacherId = teacherId;
    renderPage();
    await waitFor(() => expect(filter("Giáo viên").textContent).toBe(name));
    fireEvent.mouseDown(filter("Loại GV"));
    fireEvent.click(screen.getByRole("option", { name: "Thỉnh giảng" }));
    expect(page.update).toHaveBeenCalledWith({ teacherType: "VISITING", teacherId: kept });
  });

  it("titles the table by the chosen type and opens the export dialog with it", async () => {
    staff();
    page.search.teacherType = "REGULAR";
    renderPage();
    expect(screen.getByRole("heading", { name: "BẢNG CHI TIẾT TKB GIÁO VIÊN CHÍNH THỨC" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Xuất Excel (chi tiết + từng tháng)" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent("Chính thức");
  });

  it.each([
    [{}, "BẢNG CHI TIẾT TKB GIÁO VIÊN"],
    [{ teacherId: "a" }, "BẢNG CHI TIẾT TKB GIÁO VIÊN CHÍNH THỨC"],
    [{ teacherId: "b" }, "BẢNG CHI TIẾT TKB GIÁO VIÊN DẠY THỈNH GIẢNG"],
  ])("titles «Tất cả» with %j after the chosen person, if any", async (chosen, title) => {
    staff();
    Object.assign(page.search, chosen);
    renderPage();
    expect(await screen.findByRole("heading", { name: title })).toBeInTheDocument();
  });

  it("opening a teacher from the month sheet drops the type filter, which could hide them", () => {
    staff();
    page.search = { sheet: "2026-06", year: 2026, role: "MAIN", teacherType: "VISITING" };
    page.month = { month: "2026-06", status: "OPEN", weeks: [], rows: [{ teacherId: "a", teacherName: "An", weekTotals: [], total: 1 }] };
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "An" }));
    expect(page.update).toHaveBeenCalledWith(expect.objectContaining({ teacherId: "a", teacherType: undefined }));
  });

  it("lists the teachers although the latest month has no lessons, in Vietnamese order, never blank", async () => {
    serve([user("b", "Đỗ B"), user("a", "An"), user("c", "")]);
    expect(await teacherOptions(4)).toEqual(["Tất cả", "An", "c@example.test", "Đỗ B"]);
    expect(listEmployees).toHaveBeenCalledWith({ role: "lms.instructor", limit: 100, page: 1 }, expect.anything());
  });

  it("lists every page of more than 100 teachers", async () => {
    serve(Array.from({ length: 101 }, (_, i) => user(`t${i}`, `GV ${String(i).padStart(3, "0")}`)));
    expect((await teacherOptions(102)).at(-1)).toBe("GV 100");
  });

  it("lists a teacher whose account is INACTIVE", async () => {
    serve([user("a", "Đã Nghỉ", "INACTIVE")]);
    expect(await teacherOptions(2)).toContain("Đã Nghỉ");
  });

  it("keeps the table and «Tất cả» when the list cannot be read", async () => {
    vi.mocked(listEmployees).mockRejectedValue(Object.assign(new Error("forbidden"), { status: 403 }));
    expect(await teacherOptions(1)).toEqual(["Tất cả"]);
    expect(screen.getByRole("table", { name: "Bảng chi tiết tiết dạy", hidden: true })).toBeInTheDocument();
  });
});
