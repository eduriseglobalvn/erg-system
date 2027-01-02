import type { ChatReportPerson, ChatSanction } from "../api/chat-api";

/** «Nguyễn An · Lớp 9A2 · THCS …», as much as the server knows. It sends no person for a deleted account. */
export function reportPersonLine(person: ChatReportPerson | null | undefined) {
  if (!person) return "Tài khoản đã xoá";
  return [person.displayName || "Chưa có tên", person.classLabel, person.schoolName].filter(Boolean).join(" · ");
}

export const offenceLabel = (no: number) => (no === 1 ? "Lần đầu" : `Lần ${no}`);
export const offenceTone = (no: number) => (no === 1 ? "neutral" : no < 4 ? "warning" : "error");

/** What was done: «Nhắc nhở», «Khoá 1 ngày»… */
export function sanctionLabel({ kind, days }: Pick<ChatSanction, "kind" | "days">) {
  if (kind === "DISMISS") return "Không vi phạm";
  if (kind === "REMIND") return "Nhắc nhở";
  return days ? `Khoá ${days} ngày` : "Khoá đến khi mở lại";
}
