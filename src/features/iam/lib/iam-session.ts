import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { AUTH_BYPASS_ENABLED } from "@/platform/auth/config/auth-bypass";
import { evaluatePermission } from "@/platform/auth/permissions/permission-evaluator";
import type { RoutePermission } from "@/platform/auth/permissions/route-permission-matrix";

function holds(permission: RoutePermission | "*") {
  if (AUTH_BYPASS_ENABLED) return true;
  const session = getAuthScope("lcms").session;
  return evaluatePermission({ permission, grantedPermissions: session?.permissions ?? [], deniedPermissions: session?.deniedPermissions ?? [] });
}

/** What the signed-in person may do in the console. Only hides buttons: the API checks every call again. */
export function getIamAbilities() {
  return {
    /** Create, edit, delete roles and groups. */
    manage: holds("rbac.role.manage"),
    /** Grant, extend and revoke access. */
    assign: holds("rbac.role.assign"),
    readAudit: holds("audit.read"),
    /** Holder of "*": the only one who may knowingly give an outside account a role that writes. */
    everything: holds("*"),
  };
}
