import { hasVietnamese } from "@/lib/api-client/student-error-text";

/** The game server refuses a move in English; players read it in Vietnamese. Keyed by the refusal's code. */
const BY_CODE: Record<string, string> = {
  BAD_BID: "Giá đặt quá thấp hoặc nhiều hơn số em đang có.",
  BAD_CELL: "Không chọn được ô này.",
  BAD_FLEET: "Tàu chưa đặt được ở chỗ đó. Xếp lại nhé.",
  BAD_MESSAGE: "Máy chủ chưa đọc được thao tác. Thử lại nhé.",
  BAD_MOVE: "Nước đi này không hợp lệ.",
  BAD_OFFER: "Lời đề nghị này không còn nữa.",
  BAD_OPTION: "Không có lựa chọn này.",
  BAD_PASSWORD: "Mật khẩu chưa đúng.",
  BAD_ROUND: "Trò chơi không có vòng này.",
  BAD_SALE: "Ở đây không có gì để bán.",
  BAD_SETTINGS: "Cài đặt phòng chưa hợp lệ.",
  BAD_SLOT: "Không có ô chứa này.",
  BAD_STATE: "Chưa làm được việc này vào lúc này.",
  BAD_TARGET: "Không chọn được mục tiêu này.",
  BAD_TEAM: "Không có người chơi hoặc nhóm này.",
  BAD_UPGRADE: "Ở đây không có công trình để nâng cấp.",
  FORBIDDEN: "Tài khoản chưa được phép làm việc này trong phòng.",
  HOST_ONLY: "Chỉ thầy cô chủ phòng làm được việc này.",
  INTERNAL: "Máy chủ đang lỗi. Thử lại sau ít phút.",
  LATE_JOIN_CLOSED: "Trận đã bắt đầu, phòng không nhận người vào muộn.",
  NOT_A_PLAYER: "Chỉ người chơi mới làm được việc này.",
  NOT_CURRENT_QUESTION: "Câu hỏi này đã qua rồi.",
  NOT_FOUND: "Không tìm thấy phòng.",
  NOT_HACKING: "Chưa có gì để phá mã lúc này.",
  NOT_IN_CLASS: "Tài khoản này không có trong lớp của phòng.",
  NOT_LOOT_PICK: "Chưa có gói nào để mở.",
  NOT_PLACING: "Tàu đã xếp xong rồi.",
  NOT_SUBSCRIBED: "Kết nối tới phòng chưa sẵn sàng. Thử lại nhé.",
  NOT_YOUR_TURN: "Chưa tới lượt của em.",
  NO_AUCTION: "Lúc này không có gì đang bán.",
  NO_CARD: "Chưa dùng được thẻ này lúc này.",
  NO_ENERGY: "Không đủ năng lượng.",
  NO_MONEY: "Không đủ tiền.",
  NO_OFFER: "Lúc này chưa đề nghị được.",
  NO_QUESTIONS: "Phòng chưa có câu hỏi nào chơi được.",
  NO_SCANS: "Trả lời một câu hỏi để có lượt quét.",
  NO_SHELL: "Đã hết đạn loại này.",
  NO_TABLE: "Em chưa ngồi vào bàn nào.",
  RATE_LIMITED: "Em thao tác nhanh quá. Chờ một chút rồi thử lại.",
  REPLACED: "Tài khoản đang mở ở máy khác.",
  ROOM_CLOSED: "Phòng đã đóng.",
  ROOM_NOT_RUNNING: "Trận chưa chạy.",
  ROOM_PAUSED: "Trận đang tạm dừng.",
  TOO_LARGE: "Nội dung gửi quá lớn.",
  TOO_MANY_ATTEMPTS: "Thử quá nhiều lần. Chờ một phút rồi thử lại.",
  TOO_MANY_TOPICS: "Máy đang mở quá nhiều kết nối. Tải lại trang nhé.",
  UNKNOWN_TOPIC: "Không tìm thấy phòng.",
  UNKNOWN_TYPE: "Trò chơi chưa hỗ trợ thao tác này.",
};

/** Vietnamese text of a refusal from the game server; text that is already Vietnamese is kept. */
export function gameErrorText(error: { code: string; message?: string }): string {
  if (error.message && hasVietnamese(error.message)) return error.message;
  return BY_CODE[error.code] ?? "Thao tác chưa thực hiện được. Thử lại nhé.";
}
