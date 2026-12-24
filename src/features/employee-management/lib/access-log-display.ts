import { formatUserAgent } from "@/features/employee-management/lib/user-agent";
import { accessDeniedWorkspaceLabel, workspaceFromAccessDeniedPortal } from "@/platform/auth/utils/access-denied";
import type { SecurityFeedItem } from "@/features/employee-management/types/employee-management";

const EVENT_SENTENCE: Record<string, string> = {
  LOGIN_SUCCESS: "Đăng nhập thành công",
  LOGIN_FAILED: "Đăng nhập không thành công",
  LOGIN_FAILURE: "Đăng nhập không thành công",
  LOGIN_ATTEMPT: "Thử đăng nhập",
  LOGIN_THROTTLE_REQUIRED: "Đăng nhập bị giới hạn do thử quá nhiều lần",
  LOGOUT: "Đăng xuất",
  ACCOUNT_LOCKED: "Tài khoản bị khoá",
  SESSION_CREATED: "Mở phiên đăng nhập mới",
  SESSION_REPLACED: "Phiên đăng nhập bị thay thế bởi thiết bị khác",
  RAPID_SESSION_REPLACEMENT: "Đổi phiên đăng nhập liên tục trong thời gian ngắn",
  SESSION_REVOKED: "Phiên đăng nhập bị thu hồi",
  SESSIONS_REVOKED: "Tất cả phiên đăng nhập bị thu hồi",
  PASSWORD_RESET: "Đặt lại mật khẩu",
  CREDENTIAL_RESET: "Cấp lại thông tin đăng nhập",
  USER_UPDATED: "Cập nhật tài khoản",
  EMPLOYEE_UPDATED: "Cập nhật hồ sơ nhân sự",
  EMPLOYEE_LOGIN_UNLOCKED: "Mở khoá đăng nhập cho nhân sự",
  TEACHER_CREDENTIAL_RESET: "Đặt lại mật khẩu cho nhân sự",
  TEACHER_INVITE_RESENT: "Gửi lại lời mời cho nhân sự",
  ROLE_CREATED: "Tạo nhóm quyền",
  ROLE_UPDATED: "Cập nhật nhóm quyền",
  ROLE_CHANGED: "Thay đổi nhóm quyền của tài khoản",
  ASSIGNMENT_CREATED: "Gán quyền cho tài khoản",
  AUTHZ_CHANGED: "Thay đổi phân quyền",
  AUTHORIZATION_CHANGED: "Thay đổi phân quyền",
  AUTHZ_VERSION_CHANGED: "Thay đổi phân quyền",
  NEW_DEVICE_SIGN_IN: "Đăng nhập trên thiết bị mới",
  REFRESH_TOKEN_REUSE: "Phiên đăng nhập bị dùng lại bất thường",
  PASSWORD_CHANGE: "Đổi mật khẩu",
  STATUS_CHANGED: "Thay đổi trạng thái tài khoản",
  EMPLOYEE_STATUS_CHANGED: "Thay đổi trạng thái tài khoản",
  USER_ROLES_CHANGED: "Thay đổi nhóm quyền của tài khoản",
  USER_DELETED: "Xoá tài khoản",
  USER_RESTORED: "Khôi phục tài khoản",
  USER_PURGED: "Xoá vĩnh viễn tài khoản",
  TEACHER_ACCOUNT_PROVISIONED: "Tạo tài khoản giáo viên",
  ACCOUNT_PROFILE_UPDATED: "Cập nhật hồ sơ tài khoản",
  EMAIL_INVITE: "Gửi thư mời kích hoạt",
  RECOVERY_EMAIL_CHALLENGE_SENT: "Gửi mã xác minh email khôi phục",
  RECOVERY_EMAIL_VERIFIED: "Xác minh email khôi phục",
};

/** "auth.login.success" and "login_success" both read as LOGIN_SUCCESS. */
const eventKey = (code?: string | null) => (code ?? "").trim().toUpperCase().replace(/[.\s-]+/g, "_").replace(/^AUTH_/, "");

const SOURCE_FALLBACK: Record<string, string> = {
  LOGIN_ATTEMPT: "Đăng nhập",
  SECURITY_EVENT: "Cảnh báo bảo mật",
  SESSION: "Hoạt động phiên đăng nhập",
  USER_ACTIVITY: "Hoạt động quản trị",
};

export function describeSecurityEvent(item: Pick<SecurityFeedItem, "eventType" | "riskCode" | "sourceType">) {
  return (
    EVENT_SENTENCE[eventKey(item.riskCode)] ??
    EVENT_SENTENCE[eventKey(item.eventType)] ??
    SOURCE_FALLBACK[item.sourceType ?? ""] ??
    "Hoạt động khác"
  );
}

const REASON_LABEL: Record<string, string> = {
  CREDENTIAL_RESET: "Do đặt lại mật khẩu",
  DEVICE_IDLE: "Thiết bị không hoạt động quá lâu",
  DEVICE_LIMIT: "Vượt số thiết bị cho phép",
  LOGOUT: "Người dùng đăng xuất",
  LOGOUT_ALL: "Đăng xuất khỏi mọi thiết bị",
  LOGOUT_OTHERS: "Đăng xuất các thiết bị khác",
  PASSWORD_CHANGED: "Do đổi mật khẩu",
  REFRESH_TOKEN_REUSE: "Phiên bị dùng lại bất thường",
  SESSION_REPLACED: "Đăng nhập trên thiết bị khác",
  USER_REVOKED: "Quản trị viên thu hồi",
};

/** Lý do dạng câu thì giữ; mã máy (login_success, status_changed_inactive…) đổi sang tiếng Việt hoặc ẩn. */
export function describeReason(reason?: string | null) {
  const value = reason?.trim();
  if (!value) return "";
  if (!/^[A-Za-z0-9_.:-]+$/.test(value)) return value;
  const key = eventKey(value);
  if (key.startsWith("STATUS_CHANGED")) return "Do đổi trạng thái tài khoản";
  return REASON_LABEL[key] ?? "";
}

/** "ADMIN" -> "Cổng quản trị"; mã lạ thì bỏ trống. */
export function describePortal(portal?: string | null) {
  return workspaceFromAccessDeniedPortal(portal) ? accessDeniedWorkspaceLabel(portal) : "";
}

export type AccessResult = "success" | "failed" | "warning" | "revoked" | "unknown";

export function accessResult(item: Pick<SecurityFeedItem, "result">): AccessResult {
  const value = (item.result ?? "").toUpperCase();
  if (value === "FAILED" || value === "FAILURE" || value === "DENIED") return "failed";
  if (value === "WARNING") return "warning";
  if (value === "REVOKED") return "revoked";
  if (value === "SUCCESS") return "success";
  return "unknown";
}

export const ACCESS_RESULT_LABEL: Record<AccessResult, string> = {
  failed: "Thất bại",
  warning: "Cảnh báo",
  success: "Thành công",
  revoked: "Đã thu hồi",
  unknown: "Không rõ",
};

const LOOPBACK = /^(::1|0:0:0:0:0:0:0:1|127\.\d+\.\d+\.\d+|::ffff:127\.0\.0\.1)$/;

export function formatIpAddress(ip?: string | null) {
  const value = ip?.trim();
  if (!value) return "—";
  return LOOPBACK.test(value) ? "localhost" : value;
}

/** "Chrome · Windows" từ user agent trong metadata; không có thì dùng nền tảng. */
export function describeDevice(item: Pick<SecurityFeedItem, "metadata" | "platform">) {
  const meta = item.metadata ?? {};
  const raw = meta.userAgent ?? meta.user_agent;
  const parsed = formatUserAgent(typeof raw === "string" ? raw : undefined);
  if (parsed) return parsed;
  if (item.platform === "WEB_MOBILE") return "Di động";
  if (item.platform === "WEB_DESKTOP") return "Máy tính";
  return "—";
}

/**
 * One sign-in is stored twice (the login attempt and the session it opened): keep the attempt, drop the session row
 * of the same person within a few seconds.
 * shortcut: only pairs that land on the same loaded page are merged, so the total still counts both; dedupe on the server with erg-spring-boot#257.
 */
export function mergeSignInRows<T extends Pick<SecurityFeedItem, "eventType" | "occurredAt" | "sourceType" | "userId">>(items: readonly T[]): T[] {
  const logins = items.filter((item) => item.sourceType === "LOGIN_ATTEMPT" && item.eventType === "LOGIN_SUCCESS");
  const near = (a: string, b: string) => Math.abs(new Date(a).getTime() - new Date(b).getTime()) <= 5000;
  return items.filter((item) => !(
    item.sourceType === "SESSION" && item.eventType === "SESSION_CREATED" && item.userId
    && logins.some((login) => login.userId === item.userId && near(login.occurredAt, item.occurredAt))
  ));
}
