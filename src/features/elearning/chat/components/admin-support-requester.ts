import type { ChatConversation } from "../api/chat-api";

export const ROLE_LABEL: Record<string, string> = { STUDENT: "Học sinh", TEACHER: "Giáo viên" };

/** Who opened a support ticket: its only participant that is not support staff. */
export function requester(ticket: ChatConversation) {
  return ticket.participants.find((p) => p.role !== "STAFF");
}
