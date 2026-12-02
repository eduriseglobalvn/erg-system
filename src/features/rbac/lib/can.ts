import { AUTH_BYPASS_ENABLED } from "@/platform/auth/config/auth-bypass";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { evaluatePermission } from "@/platform/auth/permissions/permission-evaluator";

/** Whether the signed-in person holds `permission`; use it to hide write buttons (the API still enforces it with a 403). */
export function can(permission: string): boolean {
  if (AUTH_BYPASS_ENABLED) return true;
  const session = getAuthScope("lcms").session;
  return evaluatePermission({ permission, grantedPermissions: session?.permissions ?? [], deniedPermissions: session?.deniedPermissions ?? [] });
}

/** Quản trị toàn hệ thống: role system.super_admin plus "*", the same test the backend uses for platform-wide actions. */
export function isPlatformAdmin(): boolean {
  if (AUTH_BYPASS_ENABLED) return true;
  const { roles, permissions } = getAuthScope("lcms");
  return roles.some((role) => role.trim().toLowerCase() === "system.super_admin") && permissions.includes("*");
}
