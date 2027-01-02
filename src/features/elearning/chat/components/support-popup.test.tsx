import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { createFakeRealtime } from "@/test/fake-realtime";

import { loadMessages, loadSupportQueue, loadSupportStaff, type ChatConversation, type ChatMessage } from "../api/chat-api";
import { SupportPopup } from "./support-popup";

const holder = vi.hoisted(() => ({ fake: null as unknown, path: "/admin" }));
const viewer = vi.hoisted(() => ({ readOnly: false }));
vi.mock("@/platform/auth/access/my-access", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/platform/auth/access/my-access")>();
  const { viewOnlySchoolAccess: answer } = await import("@/test/fixtures/my-access-fixtures");
  return { ...real, useMyAccess: () => real.createMyAccessView(viewer.readOnly ? answer : null, {}) };
});
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@tanstack/react-router", () => ({
  Link: "a",
  useLocation: ({ select }: { select: (location: { pathname: string }) => unknown }) => select({ pathname: holder.path }),
}));
vi.mock("@/lib/realtime/realtime-client", () => ({ realtimeClient: () => (holder.fake as { client: unknown }).client }));
vi.mock("../api/chat-api", async (actual) => ({ ...(await actual<object>()), loadMessages: vi.fn(), loadSupportQueue: vi.fn(), loadSupportStaff: vi.fn() }));

const renderPopup = () => render(
  <QueryClientProvider client={new QueryClient()}><SupportPopup fullPagePath="/admin/support" /></QueryClientProvider>,
);

beforeEach(() => {
  holder.fake = createFakeRealtime();
  holder.path = "/admin";
  viewer.readOnly = false;
  vi.mocked(loadSupportQueue).mockReset();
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

it("aLongMessageWithoutSpacesIsCutInTheQueueAndWrapsInTheTicket", async () => {
  const long = "x".repeat(500);
  const message = { id: "m1", senderId: "u1", body: long, conversationId: "s1", attachments: [], attachmentIds: [], link: null, reactions: [], myReaction: null, hidden: false, createdAt: "2026-12-22T13:12:00Z" } as ChatMessage;
  const [ticket] = await loadSupportQueue("lcms", {});
  vi.mocked(loadSupportQueue).mockResolvedValue([{ ...ticket, lastMessage: message }]);
  vi.mocked(loadMessages).mockResolvedValue([message]);
  renderPopup();
  fireEvent.click(await screen.findByRole("button", { name: "Hỗ trợ" }));

  const preview = await screen.findByText(new RegExp(`^${long}`));
  expect(preview).toHaveStyle({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" });
  expect(preview.parentElement).toHaveStyle({ minWidth: "0" });

  fireEvent.click(preview);
  const body = await screen.findByText(long);
  expect(getComputedStyle(body).getPropertyValue("overflow-wrap")).toBe("anywhere");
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

it("asks nothing and shows nothing for someone who does not answer support", async () => {
  viewer.readOnly = true;
  renderPopup();
  await new Promise((resolve) => { setTimeout(resolve, 20); });
  expect(loadSupportQueue).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: "Hỗ trợ" })).toBeNull();
});
