import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, expect, test, vi } from "vitest";

import { ErgMuiProvider } from "@/themes/ErgMuiProvider";

import { mapNotificationItem, toPageResponse } from "@/features/notifications/api/notification-mappers";
import type { NotificationFeedItem } from "@/features/notifications/api/notification-types";

import type { CampaignResponse } from "../api/campaign-types";
import { AdminInboxScreen } from "./admin-inbox-screen";

const nav = vi.hoisted(() => ({ navigate: vi.fn(), searchStr: "?tab=SENT" }));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => nav.navigate,
  useLocation: ({ select }: { select: (location: { searchStr: string }) => string }) => select({ searchStr: nav.searchStr }),
}));
vi.mock("../model/can-send-campaigns", () => ({ canSendCampaigns: () => true }));

const boxes = vi.hoisted(() => ({ calls: [] as Array<{ box: string; mine: boolean }>, items: {} as Record<string, CampaignResponse[]> }));
vi.mock("../api/campaign-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api/campaign-api")>()),
  fetchCampaigns: async (input: { box: string; mine: boolean }) => {
    boxes.calls.push(input);
    const items = boxes.items[input.box] ?? [];
    return { items, page: 0, totalItems: items.length, hasNext: false };
  },
  fetchCampaignSummary: async () => ({ sentThisMonth: 12, avgViewedRate: 0.78, unackedTotal: 214, unackedCampaigns: 2 }),
}));

const inbox = vi.hoisted(() => ({ items: [] as NotificationFeedItem[], read: [] as string[] }));
vi.mock("@/features/notifications/api/notification-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/notifications/api/notification-api")>()),
  fetchNotificationFeed: async ({ status }: { status?: string }) => {
    const items = status === "unread" ? inbox.items.filter((item) => item.unread) : inbox.items;
    return toPageResponse(items, 0, 50, items.length);
  },
  fetchUnreadNotificationCount: async () => ({ unread: inbox.items.filter((item) => item.unread).length }),
  markNotificationRead: async (id: string) => { inbox.read.push(id); return { read: true, updated: 1 }; },
}));

const tk = vi.hoisted(() => ({ approvals: vi.fn(), bulkApprove: vi.fn(), reject: vi.fn() }));
vi.mock("@/features/timekeeping/api/timekeeping-api", () => ({ timekeepingApi: tk }));
const session = vi.hoisted(() => ({ permissions: ["timekeeping.approve"] }));
vi.mock("@/platform/auth/api/auth-storage", async (importOriginal) => ({ ...(await importOriginal<object>()), getAuthScope: () => ({ session }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const chat = (id: string, title: string, bodyPreview: string, readAt?: string) =>
  mapNotificationItem({ id, title, bodyPreview, readAt, eventType: "CHAT_MESSAGE", sourceType: "chat_conversation", sourceId: `c-${id}`, actionUrl: `/admin/support?conversation=c-${id}`, createdAt: "2026-12-25T03:00:00Z" });

function viewport(desktop: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: desktop && query.includes("min-width"),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
    }),
  });
}

function wrap() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<ErgMuiProvider><QueryClientProvider client={client}><AdminInboxScreen /></QueryClientProvider></ErgMuiProvider>);
}

beforeEach(() => {
  nav.navigate.mockReset();
  nav.searchStr = "?tab=SENT";
  session.permissions = ["timekeeping.approve"];
  tk.approvals.mockReset().mockResolvedValue({
    total: 1,
    items: [{ requesterName: "Lê Thu Hà", overdue: true, request: { id: "r1", code: "DT-1", type: "WFH", status: "PENDING", fromDate: "2026-12-30", toDate: "2026-12-30", note: "Con ốm" } }],
  });
  tk.bulkApprove.mockReset().mockResolvedValue({ approved: ["r1"], skipped: [] });
  tk.reject.mockReset().mockResolvedValue({});
  inbox.read = [];
  inbox.items = [chat("1", "Viết Phong", "hết cho xp rồi"), chat("2", "Diệp Tiên", "sao con không lên bậc"), chat("3", "Viết Phong", "không có xp", "2026-12-25T04:00:00Z"), mapNotificationItem({ id: "4", title: "Họp giao ban", createdAt: "2026-12-24T03:00:00Z" })];
  boxes.calls = [];
  boxes.items = {
    SENT: [{ id: "c1", title: "Lịch nghỉ lễ", status: "SENT", recipientCount: 10, viewedCount: 5, pushEnabled: true }],
    DRAFT: [{ id: "d1", title: "Nháp họp", status: "DRAFT" }],
  };
});

test("md and up: Nhận / Gửi đi, KPI row and the Đã gửi table; a row opens the campaign detail", async () => {
  viewport(true);
  wrap();

  expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Nhận", "Gửi đi"]);
  expect(within(screen.getByRole("group", { name: "Thông báo gửi đi" })).getAllByRole("button").map((chip) => chip.textContent)).toEqual(["Đã gửi", "Lên lịch", "Nháp"]);
  expect(await screen.findByText("78%")).toBeInTheDocument();
  const table = await screen.findByRole("table", { name: "Thông báo đã gửi" });
  expect(boxes.calls.at(-1)).toMatchObject({ box: "SENT", mine: false });
  fireEvent.click(within(table).getByRole("button", { name: "Lịch nghỉ lễ" }));
  expect(nav.navigate).toHaveBeenCalledWith({ href: "/admin/notifications/sent/c1" });

  fireEvent.click(screen.getByRole("button", { name: "Chỉ của tôi" }));
  expect(screen.getByRole("button", { name: "Chỉ của tôi" })).toHaveAttribute("aria-pressed", "true");
  await screen.findByRole("table", { name: "Thông báo đã gửi" });
  expect(boxes.calls.at(-1)).toMatchObject({ box: "SENT", mine: true });
});

test("below md: the phone list stays; sent rows open the detail, drafts open compose", async () => {
  viewport(false);
  const { unmount } = wrap();

  expect(screen.queryByRole("table")).toBeNull();
  expect(screen.queryByText("Đã gửi tháng này")).toBeNull();
  const list = await screen.findByRole("list", { name: "Thông báo đã gửi" });
  fireEvent.click(within(list).getByRole("button"));
  expect(nav.navigate).toHaveBeenLastCalledWith({ href: "/admin/notifications/sent/c1" });
  unmount();

  nav.searchStr = "?tab=DRAFT";
  wrap();
  fireEvent.click(within(await screen.findByRole("list", { name: "Bản nháp" })).getByRole("button"));
  expect(nav.navigate).toHaveBeenLastCalledWith({ href: "/admin/notifications/compose/d1" });
});

test("Lên lịch lists the scheduled box", async () => {
  viewport(true);
  nav.searchStr = "?tab=SCHEDULED";
  wrap();
  expect(await screen.findByText("Chưa hẹn giờ thông báo nào.")).toBeInTheDocument();
  expect(boxes.calls.at(-1)).toMatchObject({ box: "SCHEDULED", mine: true });
});

test("Nhận: requests to approve come first and are decided in place", async () => {
  viewport(true);
  nav.searchStr = "";
  wrap();
  const requests = await screen.findByRole("list", { name: "Đơn chờ duyệt" });
  expect(tk.approvals).toHaveBeenCalledWith(expect.objectContaining({ box: "MINE" }), expect.anything());
  expect(within(requests).getByText(/Con ốm/)).toBeInTheDocument();

  fireEvent.click(within(requests).getByRole("button", { name: "Duyệt đơn DT-1" }));
  await vi.waitFor(() => expect(tk.bulkApprove).toHaveBeenCalledWith({ requestIds: ["r1"] }));
  await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith("Đã duyệt đơn DT-1"));

  fireEvent.click(within(requests).getByRole("button", { name: "Từ chối đơn DT-1" }));
  const dialog = await screen.findByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "Từ chối" }));
  expect(tk.reject).not.toHaveBeenCalled();
  fireEvent.change(within(dialog).getByLabelText("Lý do"), { target: { value: "Trùng lịch" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Từ chối" }));
  await vi.waitFor(() => expect(tk.reject).toHaveBeenCalledWith("r1", { comment: "Trùng lịch" }));
});

test("a request the server will not approve in one tap says why", async () => {
  viewport(true);
  nav.searchStr = "";
  tk.bulkApprove.mockResolvedValue({ approved: [], skipped: [{ id: "r1", reason: "Không đủ phép năm" }] });
  wrap();
  fireEvent.click(await screen.findByRole("button", { name: "Duyệt đơn DT-1" }));
  await vi.waitFor(() => expect(toast.error).toHaveBeenCalledWith("Chưa duyệt đơn DT-1: Không đủ phép năm"));
});

test("Nhận without the approve permission shows messages only", async () => {
  viewport(true);
  nav.searchStr = "";
  session.permissions = [];
  wrap();
  await screen.findByRole("list", { name: "Danh sách thông báo" });
  expect(tk.approvals).not.toHaveBeenCalled();
});

test("support messages of one person fold into one line; each opens its own conversation and is marked read", async () => {
  viewport(true);
  nav.searchStr = "";
  wrap();
  const list = await screen.findByRole("list", { name: "Danh sách thông báo" });
  expect(within(list).getAllByRole("button")).toHaveLength(3);
  fireEvent.click(within(list).getByRole("button", { name: /Viết Phong, 2 tin/ }));
  const mine = await screen.findByRole("list", { name: "Tin của Viết Phong" });
  expect(nav.navigate).not.toHaveBeenCalled();
  fireEvent.click(within(mine).getByRole("button", { name: /hết cho xp rồi/ }));
  expect(nav.navigate).toHaveBeenLastCalledWith({ href: "/admin/support?conversation=c-1" });
  await vi.waitFor(() => expect(inbox.read).toEqual(["1"]));

  fireEvent.click(within(list).getByRole("button", { name: /Họp giao ban/ }));
  expect(nav.navigate).toHaveBeenLastCalledWith({ href: "/admin/notifications/4" });

  fireEvent.click(await screen.findByRole("button", { name: "Chưa đọc (3)" }));
  await vi.waitFor(() => expect(screen.queryByRole("button", { name: /Viết Phong, 2 tin/ })).toBeNull());
});
