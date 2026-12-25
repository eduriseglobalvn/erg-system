/**
 * Người–người chat (DIRECT, nhóm, phòng lớp) is switched off for now (owner, 24/12/2026): students and teachers only
 * keep the support chat with IT. Flip to true to bring the full chat back; the backend still serves everything.
 */
export const CHAT_MESSAGING_ENABLED: boolean = false;

/** The menu name of the chat page. */
export const CHAT_ENTRY_LABEL = CHAT_MESSAGING_ENABLED ? "Tin nhắn" : "Hỗ trợ IT";
