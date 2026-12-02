import { AUTH_BYPASS_ENABLED } from "@/platform/auth/config/auth-bypass";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";

export type AmsRole = "admin" | "manager" | "it_staff";
export interface AmsAccess {
  role: AmsRole;
  canSeeCost: boolean;
  canManage: boolean;
  canDelete: boolean;
  canAdmin: boolean;
}

/** `ams.finance` shows cost, `ams.manage` edits, `ams.delete` deletes, `ams.admin` configures; `*` grants all. Never reads storage directly. */
export function useAmsAccess(): AmsAccess {
  const { session } = useAuthSession("lms");
  const granted = AUTH_BYPASS_ENABLED ? ["*"] : (session?.permissions ?? []);
  const has = (permission: string) => granted.includes("*") || granted.includes(permission);
  const canAdmin = has("ams.admin");
  const canManage = has("ams.manage");
  const canDelete = has("ams.delete");
  return {
    role: canAdmin ? "admin" : canDelete ? "manager" : "it_staff",
    canSeeCost: has("ams.finance"),
    canManage,
    canDelete,
    canAdmin,
  };
}
