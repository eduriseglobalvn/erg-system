import type { RoomViewState } from "@/features/games/room-state";
import { ApiClientError } from "@/lib/api-client";

const STARTED = "Trận đã bắt đầu và phòng không nhận người vào muộn, hoặc trận sắp kết thúc. Hỏi thầy cô nhé.";
const NOT_IN_CLASS = "Tài khoản này không có trong lớp của phòng. Nhờ thầy cô kiểm tra em đang ở lớp nào.";

/** Why the room code, or the room itself, was refused over HTTP. */
export function joinErrorText(error: unknown): string {
  const status = error instanceof ApiClientError ? error.status : 0;
  if (status === 0) return "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";
  if (status === 401) return "Phiên đăng nhập đã hết. Đăng nhập lại rồi nhập mã.";
  if (status === 403) return NOT_IN_CLASS;
  if (status === 404) return "Sai mã hoặc phòng đã đóng.";
  if (status === 409) return STARTED;
  if (status === 429) return "Thử sai quá nhiều lần. Đợi một phút rồi nhập lại.";
  return `Máy chủ đang lỗi (mã ${status}). Thử lại, nếu vẫn vậy thì báo thầy cô mã này.`;
}

const CLOSED = { title: "Phòng đã đóng", text: "Thầy cô đã đóng phòng, hoặc trận đã kết thúc. Xin mã phòng mới nhé." };
const REFUSALS: Record<string, { title: string; text: string }> = {
  NOT_FOUND: CLOSED,
  ROOM_CLOSED: CLOSED,
  FORBIDDEN: { title: "Tài khoản chưa được vào trò chơi", text: "Tài khoản này chưa có quyền chơi. Nhờ thầy cô báo quản trị." },
  NOT_IN_CLASS: { title: "Không đúng lớp của phòng", text: NOT_IN_CLASS },
  LATE_JOIN_CLOSED: { title: "Không vào muộn được", text: STARTED },
  REPLACED: { title: "Tài khoản đang mở ở máy khác", text: "Một tài khoản chỉ chơi được trên một máy. Nếu đó không phải em, kiểm tra lại em đã đăng nhập đúng tài khoản của mình chưa." },
};

/** Why the live room does not open, for every game; null while it is still on its way or only lost for a moment. */
export function roomProblem(state: RoomViewState): { title: string; text: string } | null {
  const out = state.connection === "failed";
  const refusal = state.error && (out || state.phase === null) ? REFUSALS[state.error.code] : undefined;
  if (refusal) return refusal;
  // The page itself loaded, so the server is reachable: only the live connection is missing.
  if (out && state.phase === null) return { title: "Không mở được kết nối trực tiếp", text: "Máy vào được LMS nhưng chưa vào được phòng chơi. Thử mạng khác (ví dụ 4G). Nếu vẫn vậy, báo thầy cô đúng dòng chữ này." };
  return null;
}
