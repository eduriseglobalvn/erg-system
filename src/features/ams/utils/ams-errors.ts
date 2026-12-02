import { ApiClientError } from "@/lib/api-client/errors";

const BY_CODE: Record<string, string> = {
  AMS_ASSET_IN_MOVEMENT: "Có thiết bị đang nằm trong một phiếu khác chưa hoàn tất.",
  AMS_FINANCE_REQUIRED: "Bạn không có quyền xem số liệu tài chính.",
  AMS_RATE_LIMITED: "Quét quá nhiều lần, chờ một lúc rồi thử lại.",
  AMS_DRIVE_NOT_CONFIGURED: "Chưa cấu hình Google Drive để lưu tệp, báo quản trị viên.",
  AMS_DRIVE_FAILED: "Google Drive đang lỗi, thử lại sau.",
};

/** Vietnamese text for an AMS failure: known codes first, then the server's own message, then the fallback. */
export function amsErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiClientError)) return fallback;
  return BY_CODE[error.code] ?? (error.message || fallback);
}
