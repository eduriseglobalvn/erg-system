/** Ticket states in the words support staff use (the sender sees `SUPPORT_STATUS`). */
export const SUPPORT_TICKET_STATUS: Record<string, { label: string; tone: "warning" | "info" | "success" }> = {
  OPEN: { label: "Mới", tone: "warning" },
  IN_PROGRESS: { label: "Đang xử lý", tone: "info" },
  DONE: { label: "Đã xong", tone: "success" },
};
