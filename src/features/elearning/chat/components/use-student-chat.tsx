import { useQuery } from "@tanstack/react-query";

import { chatKeys, loadUnreadCount, studentChatPortal } from "../api/chat-api";
import { useInboxRealtime } from "../realtime/use-inbox-realtime";
import { ChatWorkspace, writeConversationParam } from "./chat-workspace";

/**
 * The student portal's chat wiring, mounted once by the portal runtime so the student stays online on every page.
 * `enabled`: only a signed-in student chats. `online` is false while another tab owns the session.
 * `discussion`: what Thảo luận needs to show who is online and jump into a conversation.
 */
export function useStudentChat(enabled: boolean, online: boolean, activePage: string, setPage: (page: "messages" | "announcements") => void, classId: string) {
  useInboxRealtime(enabled && online);
  const unread = useQuery({ enabled, queryFn: ({ signal }) => loadUnreadCount(studentChatPortal(), signal), queryKey: chatKeys.unread }).data;
  const openConversation = (conversationId: string) => {
    writeConversationParam("STUDENT", conversationId);
    setPage("messages");
  };
  return {
    page: enabled && activePage === "messages" ? <ChatWorkspace onShowNotices={() => setPage("announcements")} role="STUDENT" /> : null,
    unreadCount: enabled ? unread ?? 0 : undefined,
    discussion: enabled ? { classId, onOpened: openConversation } : undefined,
  };
}
