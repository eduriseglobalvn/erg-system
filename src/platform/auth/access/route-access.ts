import type { MyAccess } from "@/platform/auth/access/my-access-types";
import { evaluatePermission } from "@/platform/auth/permissions/permission-evaluator";
import { normalizePath, routeAcceptedPermissions, routePermissionForPath } from "@/platform/auth/permissions/route-permission-matrix";
import type { Workspace } from "@/platform/workspaces/workspace-domain";
import { canonicalWorkspaceForPath } from "@/platform/workspaces/workspace-route";

export type AccessClaims = {
  permissions?: readonly string[] | null;
  deniedPermissions?: readonly string[] | null;
};

/** Workspace that serves a path: the /admin, /teacher and /student prefixes, or /ams. */
export function workspaceOfPath(path: string): Workspace | undefined {
  const pathname = normalizePath(path);
  if (pathname === "/ams" || pathname.startsWith("/ams/")) return "AMS";
  return canonicalWorkspaceForPath(pathname);
}

/**
 * The one rule for opening a page, used by the route guard, the landing choice and every menu.
 * A path the server lists as known opens only when the server allows it. Any other path keeps its matrix row,
 * and so does every path while the server's answer is missing.
 */
export function isRouteOpen(path: string, workspace: Workspace, claims: AccessClaims, access: MyAccess | null): boolean {
  const entry = routePermissionForPath(path, workspace);
  // No row is a configuration mistake: nobody passes, whatever the server says.
  if (!entry) return false;
  const screen = access ? knownScreenOf(normalizePath(path), entry.path, access.routes.known) : undefined;
  if (access && screen) return access.routes.allowed.some((route) => route.path === screen);
  const grantedPermissions = grantedOf(claims, access);
  return routeAcceptedPermissions(entry).some((permission) =>
    evaluatePermission({ permission, grantedPermissions, deniedPermissions: claims.deniedPermissions ?? [] }));
}

/** The server's list also spells out what an older wide permission stands for. */
export function grantedOf(claims: AccessClaims, access: MyAccess | null): readonly string[] {
  return access ? [...(claims.permissions ?? []), ...access.permissions] : (claims.permissions ?? []);
}

/**
 * The known screen a path belongs to: itself, or for a detail page the closest known parent, unless the matrix has a
 * row nearer to the path. A portal's root is never a parent: /ams must not decide about /ams/m.
 */
function knownScreenOf(path: string, matrixPath: string, known: readonly string[]): string | undefined {
  if (known.includes(path)) return path;
  let parent = path.slice(0, path.lastIndexOf("/"));
  while (parent.split("/").length > 2 && parent.length >= matrixPath.length) {
    if (known.includes(parent)) return parent;
    parent = parent.slice(0, parent.lastIndexOf("/"));
  }
  return undefined;
}
