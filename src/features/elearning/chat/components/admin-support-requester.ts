import type { ChatConversation } from "../api/chat-api";

export const ROLE_LABEL: Record<string, string> = { STUDENT: "Học sinh", TEACHER: "Giáo viên" };

/** Who opened a support ticket: its only participant that is not support staff. */
export function requester(ticket: ChatConversation) {
  return ticket.participants.find((p) => p.role !== "STAFF");
}

/** «Học sinh · Lớp 9A2 · THCS …»: who the requester is, as far as the server says. */
export function requesterNote(ticket: ChatConversation) {
  const from = requester(ticket);
  return [ROLE_LABEL[from?.role ?? ""], from?.classLabel, from?.schoolName].filter(Boolean).join(" · ");
}
