import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { createFakeRealtime } from "@/test/fake-realtime";

import { loadSupportQueue, loadSupportStaff, type ChatConversation } from "../api/chat-api";
import { SupportPopup } from "./support-popup";

const holder = vi.hoisted(() => ({ fake: null as unknown, path: "/admin" }));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@tanstack/react-router", () => ({
  Link: "a",
  useLocation: ({ select }: { select: (location: { pathname: string }) => unknown }) => select({ pathname: holder.path }),
}));
vi.mock("@/lib/realtime/realtime-client", () => ({ realtimeClient: () => (holder.fake as { client: unknown }).client }));
vi.mock("../api/chat-api", async (actual) => ({ ...(await actual<object>()), loadSupportQueue: vi.fn(), loadSupportStaff: vi.fn() }));

const renderPopup = () => render(
  <QueryClientProvider client={new QueryClient()}><SupportPopup fullPagePath="/admin/support" /></QueryClientProvider>,
);

beforeEach(() => {
  holder.fake = createFakeRealtime();
  holder.path = "/admin";
  vi.mocked(loadSupportStaff).mockResolvedValue([]);
  vi.mocked(loadSupportQueue).mockResolvedValue([{
    id: "s1", kind: "SUPPORT", title: "Bảo Ngọc", unreadCount: 0, readOnly: false, supportStatus: "OPEN", assigneeUserId: null, lastMessage: null,
    lastMessageAt: "2026-12-22T13:12:00Z",
    participants: [{ userId: "u1", displayName: "Bảo Ngọc", role: "STUDENT", classLabel: "Lớp 9A2", schoolName: "THCS Thử" }],
  }] as unknown as ChatConversation[]);
});
afterEach(cleanup);

it("showsWaitingTicketsAndWhoSentThem", async () => {
  renderPopup();
  expect(await screen.findByText("1")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Hỗ trợ" }));
  expect(await screen.findByRole("button", { name: /Bảo Ngọc/ })).toBeInTheDocument();
  expect(screen.getByText("Học sinh · Lớp 9A2 · THCS Thử")).toBeInTheDocument();
});

it("hidesOnTheSupportPageAndForAccountsWithoutTheQueue", async () => {
  holder.path = "/admin/support";
  renderPopup();
  await vi.waitFor(() => expect(loadSupportQueue).toHaveBeenCalled());
  expect(screen.queryByRole("button", { name: "Hỗ trợ" })).toBeNull();
  cleanup();
  holder.path = "/admin";
  vi.mocked(loadSupportQueue).mockClear().mockRejectedValue(new Error("forbidden"));
  renderPopup();
  await vi.waitFor(() => expect(loadSupportQueue).toHaveBeenCalled());
  expect(screen.queryByRole("button", { name: "Hỗ trợ" })).toBeNull();
});
