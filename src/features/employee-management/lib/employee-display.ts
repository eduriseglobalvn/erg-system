import { getRoleMeta, ROLE_DISPLAY_CATALOG } from "@/platform/auth/permissions/role-display-catalog";
import type { EmployeeStatus } from "@/features/employee-management/types/employee-management";

type StatusTone = "success" | "warning" | "error" | "info" | "neutral";

const STATUS_VIEW: Record<EmployeeStatus, { label: string; tone: StatusTone }> = {
  ACTIVE: { label: "Đang hoạt động", tone: "success" },
  // INVITED is what the backend stores for a new employee who has not signed in yet (BUG-A-017).
  INVITED: { label: "Chờ kích hoạt", tone: "info" },
  PENDING: { label: "Chờ kích hoạt", tone: "info" },
  INACTIVE: { label: "Đã khoá", tone: "neutral" },
  BLOCKED: { label: "Bị chặn", tone: "error" },
  BANNED: { label: "Bị cấm", tone: "error" },
  UNKNOWN: { label: "Không xác định", tone: "neutral" },
};

export const EMPLOYEE_STATUS_FILTER_OPTIONS = (["ACTIVE", "INVITED", "INACTIVE", "BLOCKED", "BANNED"] as const).map(
  (value) => ({ value, label: STATUS_VIEW[value].label }),
);

export function employeeStatusView(status: string) {
  return STATUS_VIEW[status as EmployeeStatus] ?? STATUS_VIEW.UNKNOWN;
}

// Mirrors the backend's sign-in check.
export function signInAfterUnlock(user: { status: string; provider?: string; lifecycle?: unknown }): "ready" | "blocked" | "unknown" {
  const { status, provider, lifecycle } = user;
  if (status === "ACTIVE") return "ready";
  if (["INACTIVE", "BLOCKED", "BANNED"].includes(status)) return "blocked";
  if (status === "PENDING" && provider === "local") return "blocked"; // e-mail not verified
  const oneTimePassword = (lifecycle as { mustChangePassword?: unknown } | null | undefined)?.mustChangePassword === true;
  return status === "INVITED" && oneTimePassword ? "ready" : "unknown";
}

// Mã "user" chưa có trong catalog vai trò nên getRoleMeta trả "User"; bảng nhân sự cần tiếng Việt.
const EXTRA_ROLE_LABEL: Record<string, string> = { user: "Người dùng" };

export function employeeRoleLabel(roleCode: string) {
  return EXTRA_ROLE_LABEL[roleCode.toLowerCase()] ?? getRoleMeta(roleCode).label;
}

const ROLE_RANK = Object.keys(ROLE_DISPLAY_CATALOG);

/** Vai trò cao nhất trước (thứ tự của catalog: Quản trị, Giám đốc, …); vai trò ngoài catalog xếp sau, giữ thứ tự cũ. */
export function sortRolesByRank(roles: readonly string[]) {
  const rank = (role: string) => {
    const index = ROLE_RANK.indexOf(role.trim().toLowerCase());
    return index < 0 ? ROLE_RANK.length : index;
  };
  return [...roles].sort((a, b) => rank(a) - rank(b));
}

const SCOPE_TYPE_LABEL: Record<string, string> = {
  SYSTEM: "Toàn hệ thống",
  GLOBAL: "Toàn hệ thống",
  CENTER: "Trung tâm",
  SCHOOL: "Trường học",
  CLASS: "Lớp học",
};

/** Scope dạng "SCHOOL:<uuid>" -> tên trường; không bao giờ trả UUID thô. */
export function scopeLabel(scope: string, schoolNames: ReadonlyMap<string, string>) {
  const [type = "", id = ""] = scope.split(":");
  const upper = type.toUpperCase();
  if (upper === "SCHOOL" && schoolNames.has(id)) return schoolNames.get(id)!;
  return SCOPE_TYPE_LABEL[upper] ?? "Phạm vi khác";
}

/** Trả nhãn đầu tiên và số nhãn còn lại ("+n"). */
export function summarize(labels: readonly string[]) {
  const unique = [...new Set(labels)];
  return { first: unique[0], rest: Math.max(0, unique.length - 1), all: unique };
}
