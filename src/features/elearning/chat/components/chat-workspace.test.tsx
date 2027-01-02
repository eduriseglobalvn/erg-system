import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { StudentSidebar } from "@/features/elearning/student-dashboard/components/student-sidebar";
import { createFakeRealtime } from "@/test/fake-realtime";

import { loadContacts, loadConversations, loadMessages, markRead, sendMessage, type ChatConversation, type ChatMessage } from "../api/chat-api";
import { ChatComposer } from "./chat-composer";
import { ChatWorkspace } from "./chat-workspace";

const holder = vi.hoisted(() => ({ fake: null as unknown }));
vi.mock("../chat-flags", () => ({ CHAT_ENTRY_LABEL: "Tin nhắn", CHAT_MESSAGING_ENABLED: true }));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/lib/realtime/realtime-client", () => ({ realtimeClient: () => (holder.fake as { client: unknown }).client }));
vi.mock("@/platform/auth/api/auth-storage", async (actual) => ({ ...(await actual<object>()), getAuthScope: () => ({ accountId: "me" }) }));
vi.mock("../api/chat-api", async (actual) => ({
  ...(await actual<object>()),
  loadContacts: vi.fn(),
  loadConversations: vi.fn(),
  loadMessages: vi.fn(),
  markRead: vi.fn(),
  sendMessage: vi.fn(),
}));

const message = (id: string, senderId: string, body: string) =>
  ({ id, senderId, body, conversationId: "c1", attachments: [], attachmentIds: [], link: null, reactions: [], myReaction: null, hidden: false, createdAt: "2026-12-22T13:12:00Z" }) as ChatMessage;

const conversation = (extra: Partial<ChatConversation> = {}) => ({
  id: "c1", kind: "DIRECT", title: "Trần Bảo Ngọc", unreadCount: 0, readOnly: false, supportStatus: null, assigneeUserId: null,
  lastMessageAt: "2026-12-22T13:12:00Z", lastMessage: message("m1", "u2", "Chào bạn"),
  participants: [
    { userId: "me", displayName: "Minh Anh", role: "STUDENT", lastReadMessageId: null },
    { userId: "u2", displayName: "Trần Bảo Ngọc", role: "STUDENT", lastReadMessageId: null },
  ],
  ...extra,
}) as ChatConversation;

const renderWithClient = (ui: ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>{ui}</QueryClientProvider>);

const box = () => screen.getByRole("textbox", { name: "Nội dung tin nhắn" });
const sendButton = () => screen.getByRole("button", { name: "Gửi" });
const type = (value: string) => fireEvent.change(box(), { target: { value } });
const composer = (readOnly = false) => renderWithClient(<ChatComposer conversationId="c1" portal="elearning" readOnly={readOnly} onSent={vi.fn()} />);

beforeEach(() => {
  vi.clearAllMocks();
  holder.fake = createFakeRealtime();
  window.history.replaceState(null, "", "/student?tab=messages");
  vi.mocked(loadContacts).mockResolvedValue([{ userId: "u2", displayName: "Trần Bảo Ngọc", role: "STUDENT", academicClassId: "k1", classLabel: "9A2" }]);
  vi.mocked(loadConversations).mockResolvedValue([conversation()]);
  vi.mocked(loadMessages).mockResolvedValue([message("m1", "u2", "Bài 4 cô trả lời rồi đó")]);
  vi.mocked(markRead).mockResolvedValue(true);
});
afterEach(cleanup);

describe("chat", () => {
  it("rendersConversationsAndOpensThread", async () => {
    renderWithClient(<ChatWorkspace role="STUDENT" />);
    fireEvent.click(await screen.findByRole("button", { name: /Trần Bảo Ngọc.*Chào bạn/ }));
    expect(await screen.findByText("Bài 4 cô trả lời rồi đó")).toBeInTheDocument();
    expect(screen.getByText("Bạn cùng lớp 9A2. Giáo viên chủ nhiệm có thể xem tin bị báo cáo.")).toBeInTheDocument();
    expect(window.location.search).toBe("?tab=messages&conversation=c1");
    await waitFor(() => expect(markRead).toHaveBeenCalledWith("elearning", "c1", "m1"));
  });

  it("opens the conversation named in the URL and shows «Đã xem» under my last message", async () => {
    window.history.replaceState(null, "", "/student?tab=messages&conversation=c1");
    vi.mocked(loadConversations).mockResolvedValue([conversation({
      participants: [{ userId: "u2", displayName: "Trần Bảo Ngọc", role: "STUDENT", lastReadMessageId: "m2", classLabel: null, schoolName: null }],
    })]);
    vi.mocked(loadMessages).mockResolvedValue([message("m2", "me", "Để mình xem")]);
    renderWithClient(<ChatWorkspace role="STUDENT" />);
    expect(await screen.findByText("Đã xem")).toBeInTheDocument();
    expect(markRead).not.toHaveBeenCalled();
  });

  // jsdom has no layout, so this pins the styles that keep the text inside its pane.
  it("aLongMessageWithoutSpacesIsCutInTheListAndWrapsInTheBubble", async () => {
    const long = "x".repeat(500);
    window.history.replaceState(null, "", "/student?tab=messages&conversation=c1");
    vi.mocked(loadConversations).mockResolvedValue([conversation({ lastMessage: message("m2", "u2", long) })]);
    vi.mocked(loadMessages).mockResolvedValue([message("m1", "me", long), message("m2", "u2", long)]);
    renderWithClient(<ChatWorkspace role="STUDENT" />);

    const preview = within(await screen.findByRole("region", { name: "Cuộc trò chuyện" })).getByText(long);
    expect(preview).toHaveStyle({ minWidth: "0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" });
    expect(preview.parentElement!.parentElement).toHaveStyle({ minWidth: "0" });

    const bubbles = await within(screen.getByRole("region", { name: "Hội thoại" })).findAllByText(long);
    expect(bubbles).toHaveLength(2);
    for (const bubble of bubbles) {
      expect(getComputedStyle(bubble).getPropertyValue("overflow-wrap")).toBe("anywhere");
      expect(bubble.parentElement).toHaveStyle({ maxWidth: "70%", minWidth: "0" });
    }
  });

  it("offers a student teachers only: no classmates and no group of their own", async () => {
    vi.mocked(loadContacts).mockResolvedValue([
      { userId: "u5", displayName: "Lê Đức Huy", role: "STUDENT", academicClassId: "k1", classLabel: "9A2" },
      { userId: "t1", displayName: "Cô Hạnh", role: "TEACHER", academicClassId: "k1", classLabel: "9A2" },
    ]);
    renderWithClient(<ChatWorkspace role="STUDENT" />);
    fireEvent.click(await screen.findByRole("button", { name: "Tin nhắn mới" }));
    expect(await within(screen.getByRole("dialog")).findByText("Cô Hạnh")).toBeInTheDocument();
    expect(screen.queryByText("Lê Đức Huy")).toBeNull();
    expect(screen.queryByText("Bạn cùng lớp")).toBeNull();
    expect(screen.queryByLabelText("Tạo nhóm")).toBeNull();
  });

  it("readOnlyConversationDisablesComposer", () => {
    composer(true);
    expect(box()).toBeDisabled();
    expect(sendButton()).toBeDisabled();
    expect(screen.getByText("Bạn không còn nhắn được trong cuộc trò chuyện này.")).toBeInTheDocument();
  });

  it("blankMessageCannotBeSent", () => {
    composer();
    type("   \n ");
    expect(sendButton()).toBeDisabled();
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it("counterShowsOver4000AndBlocks", () => {
    composer();
    type("a".repeat(4001));
    expect(screen.getByText("4001/4000")).toBeInTheDocument();
    expect(sendButton()).toBeDisabled();
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it("keeps the textarea focused and enabled while and after sending", async () => {
    let release = (_: ChatMessage) => {};
    vi.mocked(sendMessage).mockReturnValue(new Promise((resolve) => { release = resolve; }));
    composer();
    type("xin chào");
    sendButton().focus(); // tapping «Gửi» takes focus off the field
    fireEvent.click(sendButton());
    await waitFor(() => expect(sendMessage).toHaveBeenCalled());
    expect(box()).toBeEnabled();
    expect(box()).toHaveAttribute("readonly");
    expect(box()).toHaveFocus();
    release(message("m3", "me", "xin chào"));
    await waitFor(() => expect(box()).toHaveValue(""));
    expect(box()).not.toHaveAttribute("readonly");
    expect(box()).toHaveFocus();
  });

  it("retryKeepsSameIdempotencyKey", async () => {
    vi.mocked(sendMessage).mockRejectedValueOnce(new Error("offline")).mockResolvedValue(message("m3", "me", "xin chào"));
    composer();
    type("xin chào");
    fireEvent.click(sendButton());
    expect(await screen.findByText(/Chưa gửi được/)).toBeInTheDocument();
    fireEvent.click(sendButton());
    await waitFor(() => expect(box()).toHaveValue(""));
    type("tin khác");
    fireEvent.click(sendButton());
    await waitFor(() => expect(sendMessage).toHaveBeenCalledTimes(3));
    const keys = vi.mocked(sendMessage).mock.calls.map(([, input]) => input.idempotencyKey);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it("sidebarShowsUnreadBadge", () => {
    const onPageChange = vi.fn();
    render(
      <StudentSidebar
        activePage="overview" initials="HS" name="Học sinh" signedIn todoCount={0} unreadCount={0} messageUnreadCount={3}
        data={{ challenger: false, grandmaster: false, className: "", division: null, rank: null, rankLabel: null, handInDays: null, streakDays: null, streakNudge: null, xp: null, tier: null }}
        onAccountOpen={vi.fn()} onPageChange={onPageChange} onSignOut={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Tin nhắn\s*3/ }));
    expect(onPageChange).toHaveBeenCalledWith("messages");
  });
});
