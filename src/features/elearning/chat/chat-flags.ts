/**
 * False hides người–người chat (DIRECT, nhóm, phòng lớp) in every build and leaves only the support chat with IT.
 * To stop students messaging each other, use the locks (class, school, system) instead: the server enforces those.
 */
export const CHAT_MESSAGING_ENABLED: boolean = true;

/** The menu name of the chat page. */
export const CHAT_ENTRY_LABEL = CHAT_MESSAGING_ENABLED ? "Tin nhắn" : "Hỗ trợ IT";
