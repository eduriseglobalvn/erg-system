import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { createFakeRealtime } from "@/test/fake-realtime";

import { loadContacts, loadConversations, type ChatContact, type ChatConversation } from "../api/chat-api";
import { TeacherMessagesPage } from "./teacher-messages-page";

const holder = vi.hoisted(() => ({ fake: null as unknown, mobile: false }));
vi.mock("../chat-flags", () => ({ CHAT_ENTRY_LABEL: "Tin nhắn", CHAT_MESSAGING_ENABLED: true }));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => holder.mobile }));
vi.mock("@/lib/realtime/realtime-client", () => ({ realtimeClient: () => (holder.fake as { client: unknown }).client }));
vi.mock("@/platform/auth/api/auth-storage", async (actual) => ({ ...(await actual<object>()), getAuthScope: () => ({ accountId: "me" }) }));
vi.mock("../api/chat-api", async (actual) => ({ ...(await actual<object>()), loadContacts: vi.fn(), loadConversations: vi.fn(), loadMessages: vi.fn().mockResolvedValue([]) }));

const conversation = (id: string, userId: string, title: string, kind = "DIRECT") => ({
  id, kind, title, unreadCount: 0, readOnly: false, supportStatus: null, assigneeUserId: null, lastMessage: null,
  lastMessageAt: "2026-12-22T13:12:00Z", participants: [{ userId: "me", role: "TEACHER" }, { userId, role: "STUDENT" }],
}) as unknown as ChatConversation;

beforeEach(() => {
  holder.fake = createFakeRealtime();
  holder.mobile = false;
  window.history.replaceState(null, "", "/teacher/messages");
  vi.mocked(loadContacts).mockResolvedValue([
    { userId: "u1", displayName: "Bảo Ngọc", role: "STUDENT", academicClassId: "k1", classLabel: "9A2" },
    { userId: "u2", displayName: "Đức Huy", role: "STUDENT", academicClassId: "k2", classLabel: "8A1" },
  ] as ChatContact[]);
  vi.mocked(loadConversations).mockResolvedValue([
    conversation("c1", "u1", "Bảo Ngọc"), conversation("c2", "u2", "Đức Huy"), conversation("c3", "", "Lỗi in điểm", "SUPPORT"),
  ]);
});
afterEach(cleanup);

it("teacherMessagesFiltersByClass", async () => {
  render(<QueryClientProvider client={new QueryClient()}><TeacherMessagesPage /></QueryClientProvider>);
  // The people in «Đang hoạt động» are buttons too: look in the conversation list only.
  const list = within(await screen.findByRole("region", { name: "Cuộc trò chuyện" }));
  expect(await list.findByRole("button", { name: /Đức Huy/ })).toBeInTheDocument();
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Lớp" }));
  fireEvent.click(await screen.findByRole("option", { name: "9A2" }));
  expect(list.getByRole("button", { name: /Bảo Ngọc/ })).toBeInTheDocument();
  expect(list.queryByRole("button", { name: /Đức Huy/ })).toBeNull();
  expect(list.getByRole("button", { name: /Lỗi in điểm/ })).toBeInTheDocument();
});

it("opens a conversation full screen on a phone, and Back returns to the list", async () => {
  holder.mobile = true;
  render(<QueryClientProvider client={new QueryClient()}><TeacherMessagesPage /></QueryClientProvider>);
  fireEvent.click(await screen.findByRole("button", { name: /Đức Huy.*Chưa có tin nhắn/ }));
  const thread = within(await screen.findByRole("dialog", { name: "Đức Huy" }));
  expect(thread.getByRole("textbox", { name: "Nội dung tin nhắn" })).toBeInTheDocument();
  fireEvent.click(thread.getByRole("button", { name: "Quay lại danh sách" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
