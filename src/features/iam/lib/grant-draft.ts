import type { CreateGrantInput, PrincipalType, ScopeType } from "@/features/iam/types/iam-types";
import { isIsoDate, todayInput } from "@/domain/formatters/format-date";

export type GrantPrincipal = { external: boolean; id: string; name: string; type: PrincipalType };
/** `path`: ids of the units above it, known when picked in the tree. */
export type GrantScope = { id: string | null; label: string; path?: string[]; type: ScopeType };
/** Last day the grant works (yyyy-MM-dd), or null = no end date; undefined = not chosen yet. */
export type GrantExpiry = string | null | undefined;
export type GrantDraft = {
  confirmExternalWrite: boolean;
  expiry: GrantExpiry;
  principal?: GrantPrincipal;
  reason: string;
  roleId?: string;
  scope?: GrantScope;
};

/** yyyy-MM-dd, `days` after today, in the person's own zone. */
export function dayFromNow(days: number, now = new Date()) {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
}

/** The API takes an instant: access lasts to the end of the chosen local day. */
export function expiryInstant(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date, 23, 59, 59).toISOString();
}

export function expiryError(expiry: GrantExpiry, external: boolean) {
  if (external && !expiry) return "Tài khoản ngoài tổ chức phải có ngày hết hạn.";
  if (expiry === undefined) return "Chọn thời hạn.";
  if (expiry !== null && !isIsoDate(expiry)) return "Ngày hết hạn không hợp lệ.";
  if (expiry !== null && expiry <= todayInput()) return "Ngày hết hạn phải sau hôm nay.";
  return "";
}

export const GRANT_STEPS = ["Chọn người hoặc nhóm", "Chọn vai trò", "Chọn phạm vi", "Thời hạn và lý do"] as const;

/** What stops the person from leaving `step` (0-based); "" when it is complete. */
export function grantStepError(step: number, draft: GrantDraft, allowedScopes: ScopeType[]) {
  if (step === 0) return draft.principal ? "" : "Chọn một người hoặc một nhóm.";
  if (step === 1) return draft.roleId ? "" : "Chọn một vai trò.";
  if (step === 2) return !draft.scope ? "Chọn nơi vai trò có hiệu lực." : allowedScopes.includes(draft.scope.type) ? "" : "Vai trò này không cấp được ở loại phạm vi đã chọn.";
  return expiryError(draft.expiry, draft.principal?.external ?? false);
}

export function grantRequest(draft: GrantDraft): CreateGrantInput {
  const { confirmExternalWrite, expiry, principal, reason, roleId, scope } = draft;
  if (!principal || !roleId || !scope) throw new Error("Grant draft is incomplete");
  return {
    principalId: principal.id,
    principalType: principal.type,
    roleId,
    scopeType: scope.type,
    ...(scope.id ? { scopeId: scope.id } : {}),
    ...(expiry ? { expiresAt: expiryInstant(expiry) } : {}),
    ...(reason.trim() ? { reason: reason.trim() } : {}),
    ...(confirmExternalWrite ? { confirmExternalWrite: true } : {}),
  };
}
