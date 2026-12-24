import { lazy, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";

import { ContentPendingSkeleton } from "@/routes/route-feedback";

import { CHAT_MESSAGING_ENABLED } from "../chat-flags";
import { chatKeys, loadUnreadCount, studentChatPortal } from "../api/chat-api";
import { useMentionPeople } from "@/features/elearning/student-dashboard/hooks/use-mention-people";
import { useInboxRealtime } from "../realtime/use-inbox-realtime";
import { writeConversationParam } from "./conversation-param";

// Chat only works online, so it stays out of the offline precache of the student portal.
const ChatWorkspace = lazy(() => import("@/features/elearning/chat/components/chat-workspace").then((m) => ({ default: m.ChatWorkspace })));

/**
 * The student portal's chat wiring, mounted once by the portal runtime so the student stays online on every page.
 * `enabled`: only a signed-in student chats. `online` is false while another tab owns the session.
 * `discussion`: what Thảo luận needs to show who is online and jump into a conversation.
 */
export function useStudentChat(enabled: boolean, online: boolean, activePage: string, setPage: (page: "messages" | "announcements") => void, classId: string) {
  useInboxRealtime(enabled && online);
  const unread = useQuery({ enabled, queryFn: ({ signal }) => loadUnreadCount(studentChatPortal(), signal), queryKey: chatKeys.unread }).data;
  const mentionPeople = useMentionPeople(studentChatPortal(), enabled);
  const openConversation = (conversationId: string) => {
    writeConversationParam("STUDENT", conversationId);
    setPage("messages");
  };
  return {
    page: enabled && activePage === "messages" ? <Suspense fallback={<ContentPendingSkeleton />}><ChatWorkspace onShowNotices={() => setPage("announcements")} role="STUDENT" /></Suspense> : null,
    unreadCount: enabled ? unread ?? 0 : undefined,
    discussion: enabled && CHAT_MESSAGING_ENABLED ? { classId, onOpened: openConversation } : undefined,
    /** Classmates and teachers the student may tag with "@" in Thảo luận. */
    mentionPeople,
  };
}
