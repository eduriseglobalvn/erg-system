import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { listEmployees } from "@/features/employee-management/api/employee-management-api";
import type { EmployeeList, EmployeeListFilters } from "@/features/employee-management/types/employee-management";
import { TeachingHoursPage } from "./teaching-hours-page";

vi.mock("@/features/employee-management/api/employee-management-api", async (actual) => ({ ...(await actual<object>()), listEmployees: vi.fn() }));
// No month sheet has a lesson: the teacher options must not come from one.
vi.mock("../api/teaching-hours-query", async (actual) => ({
  ...(await actual<object>()),
  useTeachingPeriods: () => ({ data: { rows: [{ date: "2026-06-15", teacherName: "GV Có Tiết", teacherId: "a" }], total: 1, page: 0, size: 100 }, isError: false, refetch: vi.fn() }),
  useTeachingMonthSheet: () => ({ data: { rows: [] }, isError: false, refetch: vi.fn() }),
}));
vi.mock("../../api/timekeeping-admin-query", () => ({ useTimekeepingSchools: () => ({ data: [] }) }));
vi.mock("./use-teaching-search", () => ({ useTeachingSearch: () => ({ search: { sheet: "total", year: 2026, role: "MAIN" }, update: vi.fn() }) }));

const user = (id: string, fullName: string, status = "ACTIVE") => ({ id, fullName, status, email: `${id}@example.test` });
const serve = (users: ReturnType<typeof user>[]) =>
  vi.mocked(listEmployees).mockImplementation(async ({ page, limit }: EmployeeListFilters) => ({ users: users.slice((page - 1) * limit, page * limit), meta: { total: users.length } }) as unknown as EmployeeList);

async function teacherOptions(count: number) {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><TeachingHoursPage /></QueryClientProvider>);
  const select = screen.getAllByRole("combobox").find((box) => box.closest(".MuiInputBase-root")?.textContent?.startsWith("Giáo viên"))!;
  fireEvent.mouseDown(select);
  await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(count));
  return screen.getAllByRole("option").map((option) => option.textContent);
}

describe("TeachingHoursPage teacher filter", () => {
  beforeEach(() => {
    vi.mocked(listEmployees).mockReset();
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
