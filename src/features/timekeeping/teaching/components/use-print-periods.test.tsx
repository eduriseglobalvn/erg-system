import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { timekeepingTeachingApi, type TeachingPeriodPage, type TeachingPeriodsParams } from "../../api/timekeeping-teaching-api";
import { TeachingHoursPage } from "./teaching-hours-page";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/features/employee-management/api/employee-management-api", async (actual) => ({ ...(await actual<object>()), listEmployees: vi.fn(async () => ({ users: [], meta: { total: 0 } })) }));
vi.mock("../../api/timekeeping-admin-query", () => ({ useTimekeepingSchools: () => ({ data: [] }) }));
const page = vi.hoisted(() => ({ search: {} as Record<string, unknown> }));
vi.mock("./use-teaching-search", () => ({ useTeachingSearch: () => ({ search: page.search, update: vi.fn() }) }));

const rows = (from: number, count: number) => Array.from({ length: count }, (_, i) => ({ date: "2026-06-15", periodNo: 1, teacherName: `GV ${from + i}` }));
const serve = (total: number, override?: (params: TeachingPeriodsParams) => Promise<TeachingPeriodPage> | undefined) =>
  vi.spyOn(timekeepingTeachingApi, "adminPeriods").mockImplementation(async (params) => {
    const at = params.page ?? 0;
    return (await override?.(params)) ?? { rows: rows(at * 100, Math.max(0, Math.min(100, total - at * 100))), total, page: at, size: 100 };
  });

const tree = (client: QueryClient) => <QueryClientProvider client={client}><TeachingHoursPage /></QueryClientProvider>;
const bodyRows = () => within(screen.getByRole("table", { name: "Bảng chi tiết tiết dạy" })).getAllByRole("row").length - 2;
const button = () => screen.getByRole("button", { name: /^In$/ });
/** Rows on the page each time the print dialog opened. */
let printed: number[];

async function open(total: number, override?: Parameters<typeof serve>[1]) {
  const api = serve(total, override);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(tree(client));
  await screen.findByRole("table", { name: "Bảng chi tiết tiết dạy" });
  return { api, view, rerender: () => view.rerender(tree(client)) };
}

describe("«In» on the detail tab", () => {
  beforeEach(() => {
    page.search = { sheet: "total", year: 2026, month: "2026-06", role: "ASSISTANT", schoolId: "s1", teacherId: "t1", teacherType: "VISITING" };
    printed = [];
    vi.spyOn(window, "print").mockImplementation(() => { printed.push(bodyRows()); });
    vi.mocked(toast.error).mockReset();
  });
  afterEach(() => vi.restoreAllMocks());

  it("prints every page with the filters on screen, then goes back to the page", async () => {
    const { api } = await open(250);
    fireEvent.change(screen.getByRole("textbox", { name: "Tìm lớp, nội dung" }), { target: { value: "6A1" } });
    await waitFor(() => expect(api).toHaveBeenLastCalledWith(expect.objectContaining({ q: "6A1" }), expect.anything()));
    await waitFor(() => expect(button()).toBeEnabled());
    api.mockClear();
    fireEvent.click(button());
    await waitFor(() => expect(printed).toEqual([250]));
    expect(api.mock.calls.map(([params]) => params.page).sort()).toEqual([1, 2]);
    for (const [params] of api.mock.calls) expect(params).toMatchObject({ role: "ASSISTANT", from: "2026-06-01", to: "2026-06-30", schoolId: "s1", teacherId: "t1", teacherType: "VISITING", q: "6A1" });
    expect(screen.getByText("1 buổi dạy · 250 tiết")).toBeInTheDocument();
    expect(screen.queryByText("1–100 / 250")).not.toBeInTheDocument();
    act(() => void window.dispatchEvent(new Event("afterprint")));
    expect(bodyRows()).toBe(100);
    expect(screen.getByText("1–100 / 250")).toBeInTheDocument();
  });

  it("prints a single page at once, without a request", async () => {
    const { api } = await open(80);
    api.mockClear();
    fireEvent.click(button());
    expect(printed).toEqual([80]);
    expect(api).not.toHaveBeenCalled();
  });

  it.each([
    ["a page fails", () => Promise.reject(new Error("500"))],
    ["a page is short", () => Promise.resolve({ rows: rows(200, 49), total: 250, page: 2, size: 100 })],
    ["the total moved", () => Promise.resolve({ rows: rows(200, 50), total: 251, page: 2, size: 100 })],
  ])("prints nothing and says so when %s", async (_, third) => {
    await open(250, (params) => (params.page === 2 ? third() : undefined));
    fireEvent.click(button());
    await waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
    expect(printed).toEqual([]);
    expect(bodyRows()).toBe(100);
    await waitFor(() => expect(button()).toBeEnabled());
  });

  it.each(["a filter changes", "the page unmounts"])("drops the print when %s while loading", async (how) => {
    const late: Array<() => void> = [];
    const { api, view, rerender } = await open(250, (params) =>
      params.page && params.schoolId === "s1" ? new Promise((resolve) => late.push(() => resolve({ rows: rows(params.page! * 100, params.page === 2 ? 50 : 100), total: 250, page: params.page, size: 100 }))) : undefined);
    fireEvent.click(button());
    expect(button()).toBeDisabled();
    fireEvent.click(button());
    expect(late).toHaveLength(2);
    if (how === "the page unmounts") view.unmount();
    else { page.search = { ...page.search, schoolId: "s2" }; rerender(); }
    await act(async () => late.forEach((finish) => finish()));
    expect(printed).toEqual([]);
    expect(toast.error).not.toHaveBeenCalled();
    expect(api.mock.calls[1]![1]!.aborted).toBe(true);
  });
});
