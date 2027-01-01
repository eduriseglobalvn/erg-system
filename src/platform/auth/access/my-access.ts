import { useMemo, useSyncExternalStore } from "react";

import { isMyAccessPending, readMyAccess, subscribeMyAccess } from "@/platform/auth/access/my-access-store";
import type { MyAccess } from "@/platform/auth/access/my-access-types";
import { grantedOf, isRouteOpen, workspaceOfPath, type AccessClaims } from "@/platform/auth/access/route-access";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { AUTH_BYPASS_ENABLED } from "@/platform/auth/config/auth-bypass";
import { evaluatePermission } from "@/platform/auth/permissions/permission-evaluator";

export type MyAccessView = {
  /** False while loading and when the server's answer is missing: the client matrix decides then. */
  loaded: boolean;
  pending: boolean;
  canOpen: (path: string) => boolean;
  can: (permission: string) => boolean;
  /** Without the server's answer buttons stay as they were: shown, and the API refuses what is not allowed. */
  canButton: (screenCode: string, buttonCode: string) => boolean;
  canWidget: (code: string) => boolean;
  /** Before a read the page can live without: any one of the permissions. True while the server's answer is missing. */
  mayRead: (...permissions: string[]) => boolean;
};

export function createMyAccessView(access: MyAccess | null, claims: AccessClaims, pending = false): MyAccessView {
  const grantedPermissions = grantedOf(claims, access);
  const everything = AUTH_BYPASS_ENABLED || grantedPermissions.includes("*");
  const can = (permission: string) => AUTH_BYPASS_ENABLED || evaluatePermission({ permission, grantedPermissions, deniedPermissions: claims.deniedPermissions ?? [] });
  return {
    loaded: Boolean(access),
    pending,
    canOpen: (path) => {
      const workspace = workspaceOfPath(path);
      return Boolean(workspace) && isRouteOpen(path, workspace!, AUTH_BYPASS_ENABLED ? { permissions: ["*"] } : claims, access);
    },
    can,
    canButton: (screenCode, buttonCode) => !access || everything || Boolean(access.buttons[screenCode]?.includes(buttonCode)),
    canWidget: (code) => !access || everything || access.widgets.includes(code),
    mayRead: (...permissions) => !access || permissions.some(can),
  };
}

/** The same answers outside React. */
export function getMyAccess(): MyAccessView {
  return createMyAccessView(readMyAccess(), storedClaims(), isMyAccessPending());
}

/** The server's raw answer, null while it is missing; for callers that apply the route rule with their own claims. */
export function useMyAccessAnswer(): MyAccess | null {
  return useSyncExternalStore(subscribeMyAccess, readMyAccess, () => null);
}

/** What the signed-in person may open and press. Only hides things: the API checks every call again. */
export function useMyAccess(session?: AccessClaims | null): MyAccessView {
  const access = useMyAccessAnswer();
  const pending = useSyncExternalStore(subscribeMyAccess, isMyAccessPending, () => false);
  const claims = session ?? storedClaims();
  // The stored session is parsed again on every read, so its lists are compared by content.
  const permissions = (claims.permissions ?? []).join("\n");
  const deniedPermissions = (claims.deniedPermissions ?? []).join("\n");
  return useMemo(
    () => createMyAccessView(access, { permissions: permissions.split("\n").filter(Boolean), deniedPermissions: deniedPermissions.split("\n").filter(Boolean) }, pending),
    [access, deniedPermissions, pending, permissions],
  );
}

/** Admin pages read the lcms slot, the others lms; one sign-in fills whichever the person used. */
function storedClaims(): AccessClaims {
  return getAuthScope().session ?? getAuthScope("lcms").session ?? getAuthScope("lms").session ?? {};
}
