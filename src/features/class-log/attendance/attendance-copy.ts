import { ApiClientError } from "@/lib/api-client/errors";

import type { AttendanceMark } from "./attendance-model";

/** The shell's notice about refused saves; acting on one closes it. */
export const UNSENT_TOAST = "attendance-unsent";

export const attendanceCopy = {
  empty: "Bạn không có tiết nào theo thời khoá biểu trong ngày này. Đổi ngày ở ô phía trên để mở tiết khác.",
  locked: "Phòng đào tạo đã xác nhận sổ tuần này nên không sửa được. Muốn sửa, mở sổ đầu bài và bấm «Xin sửa sổ».",
  loadError: "Không tải được dữ liệu.",
  held: "Chưa lưu",
  hint: "Mặc định cả lớp có mặt. Bấm vào em vắng hoặc muộn, hệ thống tự lưu.",
  notStarted: "Tiết này chưa bắt đầu nên chưa điểm danh được.",
  offlinePending: "Chờ đồng bộ",
  saving: "Đang lưu…",
  shortcuts: "Phím tắt: 1 Có mặt · 2 Muộn · 3 Vắng K · 4 Vắng P",
  title: "Điểm danh",
} as const;

export const markLabels: Record<AttendanceMark, string> = {
  absentExcused: "Vắng P",
  absentUnexcused: "Vắng K",
  late: "Muộn",
  present: "Có mặt",
};

const ERROR_MESSAGES: Record<string, string> = {
  ACTUAL_PERIOD_OUT_OF_RANGE: "Tiết thực tế vượt quá khung chương trình.",
  WEEK_LOCKED: "Phòng đào tạo đã xác nhận nên sổ đã khoá. Bấm «Xin sửa sổ» ở trang Sổ đầu bài.",
  MONTH_CLOSED: "Tháng đã chốt, không sửa được.",
  PERIOD_NOT_HAPPENED: "Tiết này chưa bắt đầu nên chưa điểm danh, chưa ghi sổ được.",
  NOT_TEACHER_OF_PERIOD: "Bạn không phải giáo viên của tiết này.",
  STALE_ATTENDANCE: "Điểm danh tiết này vừa được sửa ở nơi khác.",
  STALE_VERSION: "Tiết này vừa được sửa ở nơi khác.",
};

/** Names every period the change reached: in a double lesson the later periods follow the first. */
export function savedLabel(periods: readonly number[]): string {
  if (periods.length < 2) return "Đã lưu";
  return `Đã lưu tiết ${periods.slice(0, -1).join(", ")} và ${periods[periods.length - 1]}`;
}

/** `extensions.code` of the first GraphQL error, else the client error code. */
export function attendanceErrorCode(error: unknown): string | undefined {
  if (!(error instanceof ApiClientError)) return undefined;
  if (Array.isArray(error.details)) {
    for (const item of error.details as Array<{ extensions?: { code?: unknown } }>) {
      const code = item?.extensions?.code;
      if (typeof code === "string") return code;
    }
  }
  return error.code;
}

export function attendanceErrorMessage(error: unknown): string {
  const code = attendanceErrorCode(error);
  return (code && ERROR_MESSAGES[code]) || "Chưa lưu được điểm danh. Thử lại sau.";
}

/** Why a save kept on the device did not go in. */
export const unsentReason = (code: string) => ERROR_MESSAGES[code] ?? "Máy chủ chưa nhận được.";

/** Desktop count pill: only the first letter drops to lower case ("Vắng K" -> "vắng K"), as on the board. */
export const countLabel = (label: string) => label.replace(/^./u, (c) => c.toLocaleLowerCase("vi"));
