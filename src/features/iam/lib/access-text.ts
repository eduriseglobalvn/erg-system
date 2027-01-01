import type { AccessCatalog, Grant, RoleKind, RoleSummary, ScopeType } from "@/features/iam/types/iam-types";
import { formatDateVi, formatListTimeVi, formatTimeVi } from "@/domain/formatters/format-date";

export const ROLE_KIND_LABEL: Record<RoleKind, string> = { BUILT_IN: "Vai trò có sẵn", CUSTOM: "Vai trò tuỳ chỉnh", LOCKED: "Vai trò khoá, có toàn quyền" };

export const formatCount = (value: number) => value.toLocaleString("vi-VN");

/** Two letters for an avatar: first and last word of the name. */
export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((word) => word.charAt(0)).join("").toLocaleUpperCase("vi-VN") || "?";
}

/** "Hôm nay 08:12", "Hôm qua 17:05" or dd/MM/yyyy. */
export function lastSeenText(value: string | null) {
  const listed = formatListTimeVi(value);
  if (!listed) return "Chưa đăng nhập";
  if (listed === "Hôm qua") return `Hôm qua ${formatTimeVi(value)}`;
  return listed === formatDateVi(value) ? listed : `Hôm nay ${listed}`;
}

export const expiryText = (grant: Pick<Grant, "expiresAt">) => (grant.expiresAt ? `đến ${formatDateVi(grant.expiresAt)}` : "không thời hạn");

/** Second line of a grant card: who gave it, when, until when. */
export function grantOriginText(grant: Grant) {
  if (grant.source === "GROUP") return `Qua nhóm ${grant.viaGroupName ?? ""} · ${expiryText(grant)}`;
  const by = grant.grantedByName ? ` bởi ${grant.grantedByName}` : "";
  const on = formatDateVi(grant.grantedAt);
  return `Cấp trực tiếp${by}${on ? `, ${on}` : ""} · ${expiryText(grant)}`;
}

export const activeGrants = (grants: Grant[]) => grants.filter((grant) => grant.status === "ACTIVE");
export const uniqueText = (values: string[]) => [...new Set(values.filter(Boolean))];

export function scopeTypesText(types: ScopeType[], catalog?: AccessCatalog) {
  return types.map((type) => catalog?.scopeTypes.find((item) => item.code === type)?.label ?? type).join(", ");
}

/** Vietnamese search without accents: "ke toan" finds "Kế toán". */
export const foldText = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
export const matchesText = (value: string, query: string) => foldText(value).includes(foldText(query.trim()));

export const kindOfRoleLabel = (label: string, roles?: RoleSummary[]) => roles?.find((role) => role.label === label)?.kind ?? "BUILT_IN";
