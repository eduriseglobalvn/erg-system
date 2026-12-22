import { useQuery } from "@tanstack/react-query";

import { chatKeys, loadUnreadCount } from "../api/chat-api";
import { useInboxRealtime } from "../realtime/use-inbox-realtime";
import { ChatWorkspace } from "./chat-workspace";

/**
 * The student portal's chat wiring, mounted once by the portal runtime so the student stays online on every page.
 * `enabled`: only a signed-in student chats. `online` is false while another tab owns the session.
 */
export function useStudentChat(enabled: boolean, online: boolean, open: boolean, onShowNotices: () => void) {
  useInboxRealtime(enabled && online);
  const unread = useQuery({ enabled, queryFn: ({ signal }) => loadUnreadCount("elearning", signal), queryKey: chatKeys.unread }).data;
  return {
    page: enabled && open ? <ChatWorkspace onShowNotices={onShowNotices} role="STUDENT" /> : null,
    unreadCount: enabled ? unread ?? 0 : undefined,
  };
}
