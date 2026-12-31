/**
 * What a student reads when the server (or the network) refuses something. The backend answers in English;
 * a student must never see that (owner, 31/12/2026). Staff screens keep the server's own text.
 */

const VIETNAMESE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

/** True when the text already has Vietnamese letters, so it was written for the reader. */
export const hasVietnamese = (text: string) => VIETNAMESE.test(text);

/** Server messages with a meaning worth telling, matched on a part of the text. First match wins. */
const KNOWN: ReadonlyArray<readonly [part: string, text: string]> = [
  ["attempt already submitted", "Bài này đã được nộp hoặc đã thu nên câu trả lời mới không được lưu. Hãy tải lại trang."],
  ["assignment has not started", "Bài này chưa đến giờ mở. Hãy quay lại khi giáo viên mở bài."],
  ["assignment is past due", "Bài này đã hết hạn nộp. Hãy hỏi giáo viên nếu cần làm lại."],
  ["assignment is not open", "Bài này hiện không mở. Hãy hỏi giáo viên."],
  ["student is not assigned", "Bài này không giao cho bạn."],
  ["assignment does not include quiz", "Bài tập này không còn đề đó. Hãy tải lại trang."],
  ["an attempt is already in progress", "Bạn đang có một lượt làm dở cho bài này. Hãy tải lại trang để làm tiếp."],
  ["package_hash conflict", "Đề bài đã được cập nhật. Hãy tải lại trang để làm bản mới."],
  ["quiz is not open for self-practice", "Bài này chưa mở cho tự ôn."],
  ["self-practice part does not exist", "Phần tự ôn này không còn. Hãy tải lại trang."],
  ["too many answers in draft", "Bài làm có quá nhiều câu trả lời, không lưu được. Hãy báo giáo viên."],
  ["invalid question id", "Câu hỏi không hợp lệ. Hãy tải lại trang."],
  ["invalid email or password", "Mã học sinh, email hoặc mật khẩu không đúng."],
  ["timed out", "Mạng chậm, máy chủ chưa kịp trả lời. Vui lòng thử lại."],
  ["failed to fetch", "Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại."],
  ["cannot connect", "Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại."],
  ["load failed", "Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại."],
  ["networkerror", "Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại."],
];

function byStatus(status: number): string {
  if (status === 0) return "Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại.";
  if (status === 401) return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
  if (status === 403) return "Bạn không có quyền thực hiện thao tác này";
  if (status === 404) return "Không tìm thấy nội dung này. Hãy tải lại trang.";
  if (status === 408) return "Mạng chậm, máy chủ chưa kịp trả lời. Vui lòng thử lại.";
  if (status === 409) return "Thao tác này không còn hợp lệ. Hãy tải lại trang rồi thử lại.";
  if (status === 413) return "Tệp quá lớn, không gửi được.";
  if (status === 423) return "Tài khoản đang tạm khóa. Vui lòng thử lại sau ít phút.";
  if (status === 429) return "Hệ thống đang đông, vui lòng thử lại sau ít phút";
  if (status >= 500) return "Máy chủ đang bận. Vui lòng thử lại sau ít phút.";
  return "Có lỗi xảy ra. Vui lòng thử lại.";
}

/** Vietnamese text for an error message: kept when it already is Vietnamese, else a known meaning, else one by status. */
export function vietnameseErrorMessage(message: string, status: number): string {
  if (hasVietnamese(message)) return message;
  const lower = message.toLowerCase();
  return KNOWN.find(([part]) => lower.includes(part))?.[1] ?? byStatus(status);
}

/** The student portal and its quiz player live under /student. */
export function onStudentScreen(): boolean {
  return typeof window !== "undefined" && window.location.pathname.startsWith("/student");
}

const GENERIC = byStatus(-1);

/**
 * Text for an error shown to a student, whatever threw it: Vietnamese kept, a known server meaning translated,
 * and anything else (English from the server or from client code) replaced by `fallback`, which says what failed.
 */
export function studentErrorText(error: unknown, fallback: string): string {
  if (!(error instanceof Error) || !error.message) return fallback;
  const api = error as Error & { serverMessage?: unknown; status?: unknown };
  const text = vietnameseErrorMessage(
    typeof api.serverMessage === "string" ? api.serverMessage : error.message,
    typeof api.status === "number" ? api.status : -1,
  );
  return text === GENERIC ? fallback : text;
}
