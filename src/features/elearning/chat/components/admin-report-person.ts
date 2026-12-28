import type { ChatReportPerson } from "../api/chat-api";

/** «Nguyễn An · Lớp 9A2 · THCS …», as much as the server knows. It sends no person for a deleted account. */
export function reportPersonLine(person: ChatReportPerson | null | undefined) {
  if (!person) return "Tài khoản đã xoá";
  return [person.displayName || "Chưa có tên", person.classLabel, person.schoolName].filter(Boolean).join(" · ");
}
