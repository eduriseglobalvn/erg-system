import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { formatTimeVi, todayInput } from "@/domain/formatters/format-date";
import type { ApprovalPage, TodayDashboard } from "../api/timekeeping-types";
import { AdminTimekeepingMobile } from "./admin-timekeeping-mobile";

const h = vi.hoisted(() => ({
  admin: { today: vi.fn(), reviewPunch: vi.fn(), remind: vi.fn() },
  api: { approvals: vi.fn(), approve: vi.fn(), reject: vi.fn() },
  school: { rows: vi.fn() },
  navigate: vi.fn(),
  search: {} as Record<string, string>,
}));
vi.mock("../api/timekeeping-admin-api", () => ({ timekeepingAdminApi: h.admin }));
vi.mock("../api/timekeeping-api", () => ({ timekeepingApi: h.api }));
vi.mock("../api/school-punch-api", () => ({ schoolPunchApi: h.school }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@tanstack/react-router", async (importOriginal) => ({ ...(await importOriginal<object>()), useNavigate: () => h.navigate, useSearch: () => h.search }));
vi.mock("../api/timekeeping-admin-query", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useTimekeepingSchools: () => ({ data: [{ id: "s1", name: "CS Cầu Giấy" }] }),
}));

const TODAY: TodayDashboard = {
  present: 112, total: 130, late: 9, notPunched: 8, leave: 6, pendingRequests: 9,
  actionItems: [
    { kind: "PUNCH_REVIEW", targetId: "p1", userId: "u1", userName: "Lê Thị B", label: "Chấm ngoài vùng 180 m" },
    { kind: "NOT_PUNCHED_PERIOD_SOON", targetId: "u2", userId: "u2", userName: "Trần C", label: "Trần C chưa chấm, có tiết lúc 07:30" },
  ],
  recentPunches: [{ id: "p1", userName: "Lê Thị B", siteName: "CS Cầu Giấy", time: "2026-11-06T00:12:00Z", direction: "IN", status: "FLAGGED", hasPhoto: false }],
};
const APPROVALS: ApprovalPage = {
  total: 3,
  items: [{ overdue: false, requesterName: "Nguyễn A", request: { id: "r1", code: "DT-2026-0001", type: "WFH", status: "PENDING", fromDate: "2026-11-12", toDate: "2026-11-12" } }],
};

function renderMobile(dashboard: TodayDashboard = TODAY) {
  h.admin.today.mockResolvedValue(dashboard);
  h.api.approvals.mockResolvedValue(APPROVALS);
  h.school.rows.mockResolvedValue({ rows: [{ userId: "x", name: "Người Tại Trường", inState: "PENDING", outState: "NOT_OPEN" }] });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  // A fresh element each time, so a rerender reads the changed `h.search`.
  const tree = () => <QueryClientProvider client={client}><AdminTimekeepingMobile /></QueryClientProvider>;
  const view = render(tree());
  return { ...view, client, again: () => view.rerender(tree()) };
}

afterEach(() => {
  vi.clearAllMocks();
  h.search = {};
});

describe("AdminTimekeepingMobile (A05)", () => {
  it("shows the roster when supplied", async () => {
    renderMobile({ ...TODAY, people: [{ userId: "x", name: "Mai", schoolId: null, status: "NOT_PUNCHED", firstIn: null, lastOut: null, lateMinutes: 0 }] });
    expect(await screen.findByText("Danh sách chấm công")).toBeInTheDocument();
    expect(screen.getByText("Mai")).toBeInTheDocument();
    const roster = screen.getByText("Danh sách chấm công");
    const tabs = screen.getByRole("tablist", { name: "Việc cần xử lý" });
    const punches = screen.getByRole("region", { name: "Lượt chấm gần nhất" });
    expect(roster.compareDocumentPosition(tabs) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(tabs.compareDocumentPosition(punches) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it("tracks the extra punch at school too, above the queues", async () => {
    renderMobile();
    const name = await screen.findByText("Người Tại Trường");
    expect(name.compareDocumentPosition(screen.getByRole("tablist", { name: "Việc cần xử lý" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it("resets the roster search after changing school", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const view = renderMobile({ ...TODAY, people: [{ userId: "x", name: "Mai", status: "PRESENT" }] });
    const search = await screen.findByLabelText("Tìm nhân sự");
    fireEvent.change(search, { target: { value: "không có" } });
    expect(screen.queryByText("Mai")).not.toBeInTheDocument();
    h.search = { schoolId: "s1" };
    view.again();
    expect(await screen.findByText("Mai")).toBeInTheDocument();
    expect(screen.getByLabelText("Tìm nhân sự")).toHaveValue("");
    expect(consoleError.mock.calls.filter(([message]) => String(message).includes("same key"))).toEqual([]);
    consoleError.mockRestore();
  });
  it("shows the four counts and the tab counts from /admin/today", async () => {
    renderMobile();
    expect(await screen.findByRole("tab", { name: "Chờ duyệt (3)" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Cần nhắc (1)" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Lượt cần duyệt (1)" })).toBeInTheDocument();
    for (const [label, value] of [["Có mặt", "112"], ["Muộn", "9"], ["Chưa chấm", "8"], ["Nghỉ", "6"]]) {
      expect(within(screen.getByText(label, { selector: "p, span" }).parentElement as HTMLElement).getByText(value)).toBeInTheDocument();
    }
    expect(screen.getByText("Chấm công · Toàn hệ thống")).toBeInTheDocument();
  });

  it("Duyệt on a request calls approve; the page has no contained button", async () => {
    h.api.approve.mockResolvedValue({});
    const { container } = renderMobile();
    fireEvent.click(await screen.findByRole("button", { name: "Duyệt đơn DT-2026-0001" }));
    await waitFor(() => expect(h.api.approve).toHaveBeenCalledWith("r1", { comment: "" }));
    expect(container.querySelectorAll(".MuiButton-contained")).toHaveLength(0);
  });

  it("rejecting a request needs a reason and makes no call without one", async () => {
    renderMobile();
    fireEvent.click(await screen.findByRole("button", { name: "Từ chối đơn DT-2026-0001" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Từ chối" }));
    expect(await screen.findByText("Nhập lý do từ chối")).toBeInTheDocument();
    expect(h.api.reject).not.toHaveBeenCalled();
  });

  it("Duyệt on an out-of-zone punch reviews it with ACCEPT", async () => {
    h.admin.reviewPunch.mockResolvedValue({});
    renderMobile();
    fireEvent.click(await screen.findByRole("tab", { name: "Lượt cần duyệt (1)" }));
    fireEvent.click(await screen.findByRole("button", { name: "Duyệt lượt chấm của Lê Thị B" }));
    await waitFor(() => expect(h.admin.reviewPunch).toHaveBeenCalledWith("p1", { decision: "ACCEPT", comment: "" }));
  });

  it.each([
    ["every school", {}, /\/employees\/teacher-absence$/],
    ["the chosen school", { schoolId: "s1" }, /\/employees\/teacher-absence\?schoolId=s1$/],
  ])("links to all requests of %s when the page holds only some of them", async (_, search, href) => {
    h.search = search as Record<string, string>;
    renderMobile(); // 1 of 3 requests on the page
    fireEvent.click(await screen.findByRole("button", { name: "Xem tất cả 3 đơn" }));
    expect(h.navigate).toHaveBeenCalledWith(expect.objectContaining({ href: expect.stringMatching(href) }));
  });

  it("Chưa chấm lists the people to remind", async () => {
    renderMobile();
    fireEvent.click(await screen.findByRole("tab", { name: "Cần nhắc (1)" }));
    expect(await screen.findByText("Trần C chưa chấm, có tiết lúc 07:30")).toBeInTheDocument();
  });
});

const punches = (n: number): TodayDashboard["recentPunches"] =>
  Array.from({ length: n }, (_, i) => ({ id: `x${i}`, userName: `GV ${i + 1}`, schoolId: "s1", time: "2026-11-06T00:12:00Z", direction: i % 2 ? "OUT" : "IN", status: "VALID", hasPhoto: false }));
const askedDate = () => (h.admin.today.mock.calls[0]?.[0] as { date: string }).date;

describe("AdminTimekeepingMobile punches", () => {
  it("lists who punched: name, time, direction, status and the school while showing every school", async () => {
    renderMobile({ ...TODAY, recentPunches: punches(2) });
    const list = await screen.findByRole("region", { name: "Lượt chấm gần nhất" });
    expect(within(list).getByText("GV 1")).toBeInTheDocument();
    expect(within(list).getByText(`${formatTimeVi("2026-11-06T00:12:00Z")} · Vào · CS Cầu Giấy`)).toBeInTheDocument();
    expect(within(list).getByText(`${formatTimeVi("2026-11-06T00:12:00Z")} · Ra · CS Cầu Giấy`)).toBeInTheDocument();
    expect(within(list).getAllByText("Hợp lệ")).toHaveLength(2);
  });

  it("leaves the school out once one school is chosen", async () => {
    h.search = { schoolId: "s1" };
    renderMobile({ ...TODAY, recentPunches: punches(1) });
    const list = await screen.findByRole("region", { name: "Lượt chấm gần nhất" });
    expect(within(list).getByText(`${formatTimeVi("2026-11-06T00:12:00Z")} · Vào`)).toBeInTheDocument();
  });

  it("shows five, opens the rest on demand and says the API stops at twenty", async () => {
    renderMobile({ ...TODAY, recentPunches: punches(20) });
    expect(await screen.findByText("GV 5")).toBeInTheDocument();
    expect(screen.queryByText("GV 6")).not.toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(screen.getByText("Danh sách chỉ có 20 lượt mới nhất.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Xem thêm 15 lượt" }));
    expect(screen.getByText("GV 20")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(20);
    expect(screen.getByText("Danh sách chỉ có 20 lượt mới nhất.")).toBeInTheDocument();
  });

  it("says so when nobody punched", async () => {
    renderMobile({ ...TODAY, recentPunches: [] });
    expect(await screen.findByText("Chưa có lượt chấm nào.")).toBeInTheDocument();
  });
});

describe("AdminTimekeepingMobile ?date=", () => {
  it("shows the asked past day, with no remind and no 'sắp vào tiết' line", async () => {
    h.search = { date: "2026-11-06", schoolId: "s1" };
    renderMobile();
    fireEvent.click(await screen.findByRole("tab", { name: "Cần nhắc (0)" }));
    expect(askedDate()).toBe("2026-11-06");
    expect(screen.getByText("Ngày 06/11/2026")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Nhắc / })).not.toBeInTheDocument();
    expect(screen.queryByText(/sắp vào tiết/)).not.toBeInTheDocument();
  });

  it.each(["2026-02-30", "abc", "2999-01-01"])("falls back to today for %s", async (date) => {
    h.search = { date };
    renderMobile();
    await screen.findByRole("tab", { name: "Chờ duyệt (3)" });
    expect(askedDate()).toBe(todayInput());
    expect(screen.getByText(/^Hôm nay, /)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Về hôm nay" })).not.toBeInTheDocument();
  });

  it("goes back to today and keeps the school", async () => {
    h.search = { date: "2026-11-06", schoolId: "s1" };
    renderMobile();
    fireEvent.click(await screen.findByRole("button", { name: "Về hôm nay" }));
    expect(h.navigate).toHaveBeenCalledWith(expect.objectContaining({ href: expect.stringMatching(/timekeeping\?schoolId=s1$/) }));
  });

  it("changing school keeps the day", async () => {
    h.search = { date: "2026-11-06" };
    renderMobile();
    fireEvent.click(await screen.findByRole("button", { name: "Chọn cơ sở" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "CS Cầu Giấy" }));
    expect(h.navigate).toHaveBeenCalledWith(expect.objectContaining({ href: expect.stringContaining("date=2026-11-06") }));
  });
});

describe("AdminTimekeepingMobile while the next board is loading", () => {
  const never = () => new Promise<never>(() => undefined);
  const OLD = /Lê Thị B|Trần C|^Nhắc |^Duyệt |^Từ chối /;
  const expectNothingOld = () => {
    expect(screen.queryByText(OLD)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: OLD })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
  };

  it.each([
    ["the day", { date: "2026-11-06" }, {}],
    ["the school", {}, { schoolId: "s1" }],
  ])("shows nothing of the old board after %s changes", async (_, from, to) => {
    h.search = from as Record<string, string>;
    const view = renderMobile();
    await screen.findByText("Lê Thị B");
    h.admin.today.mockImplementation(never);
    h.search = to as Record<string, string>;
    view.again();
    expectNothingOld();
    expect(screen.getByRole("heading", { level: 1 }).parentElement).not.toHaveTextContent(/· \d\d:\d\d/);
  });

  it("keeps the board on screen during a refresh of the same day", async () => {
    const view = renderMobile();
    await screen.findByText("Lê Thị B");
    h.admin.today.mockImplementation(never);
    void view.client.refetchQueries();
    view.again();
    expect(screen.getByText("Lê Thị B")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Chờ duyệt (3)" })).toBeInTheDocument();
  });

  it("hides the old school's requests until the new school's arrive", async () => {
    const view = renderMobile();
    await screen.findByRole("button", { name: "Duyệt đơn DT-2026-0001" });
    h.api.approvals.mockImplementation(never);
    h.search = { schoolId: "s1" };
    view.again();
    await screen.findByRole("tab", { name: "Chờ duyệt" });
    expect(screen.queryByRole("button", { name: "Duyệt đơn DT-2026-0001" })).not.toBeInTheDocument();
  });
});

describe("AdminTimekeepingMobile reminders", () => {
  it("shows when a person was last reminded and offers Nhắc lại", async () => {
    renderMobile({ ...TODAY, reminders: [{ userId: "u2", at: new Date(Date.now() - 5 * 60_000).toISOString() }] });
    fireEvent.click(await screen.findByRole("tab", { name: "Cần nhắc (1)" }));
    expect(await screen.findByText("Đã nhắc 1 lần · 5 phút trước")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nhắc lại Trần C" })).toBeInTheDocument();
  });

  it("points to the list above for the other people not punched", async () => {
    renderMobile({ ...TODAY, people: [{ userId: "x", name: "Mai", status: "NOT_PUNCHED", canRemind: true }] });
    expect(await screen.findByRole("button", { name: "Nhắc Mai" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Cần nhắc (1)" }));
    expect(screen.getByText("Chỉ hiện người có tiết trong 30 phút tới. Người còn lại nhắc được ở danh sách bên trên.")).toBeInTheDocument();
  });
});

describe("AdminTimekeepingMobile canRemind", () => {
  it("has no button on a card whose person cannot be reminded, and does not promise reminding from the list above", async () => {
    renderMobile({ ...TODAY, people: [{ userId: "u2", name: "Trần C", status: "NOT_PUNCHED", canRemind: false }] });
    fireEvent.click(await screen.findByRole("tab", { name: "Cần nhắc (1)" }));
    expect(screen.getByText("Trần C chưa chấm, có tiết lúc 07:30")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nhắc Trần C" })).not.toBeInTheDocument();
    expect(screen.getByText("Chỉ hiện người có tiết trong 30 phút tới. Xem đủ người chưa chấm ở danh sách bên trên.")).toBeInTheDocument();
  });
});

describe("AdminTimekeepingMobile reminded today", () => {
  const reminders = [{ userId: "u2", name: "Trần C", at: new Date().toISOString(), remindedBy: "Admin A" }];

  it("closes the Cần nhắc tab with the day's reminders", async () => {
    renderMobile({ ...TODAY, reminders });
    fireEvent.click(await screen.findByRole("tab", { name: "Cần nhắc (1)" }));
    expect(screen.getByRole("heading", { name: "Đã nhắc hôm nay (1 người)" })).toBeInTheDocument();
  });

  it("is not shown for a past day", async () => {
    h.search = { date: "2026-11-06" };
    renderMobile({ ...TODAY, reminders });
    fireEvent.click(await screen.findByRole("tab", { name: "Cần nhắc (0)" }));
    expect(screen.queryByRole("heading", { name: /Đã nhắc hôm nay/ })).not.toBeInTheDocument();
  });
});
