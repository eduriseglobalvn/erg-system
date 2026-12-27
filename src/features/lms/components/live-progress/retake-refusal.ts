/** Why the server refused one more attempt, in the teacher's words (its conflicts are answered in English). */
export function retakeRefusal(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("in progress")) return "Em đang làm bài dở.";
  if (message.includes("attempt left")) return "Em vẫn còn lượt làm chưa dùng.";
  if (message.includes("hết hạn")) return message;
  return "Tải lại trang rồi thử lại.";
}
