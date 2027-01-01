import type { MyAccess } from "@/platform/auth/access/my-access-types";
import { isRouteOpen } from "@/platform/auth/access/route-access";
import { evaluatePermission } from "@/platform/auth/permissions/permission-evaluator";
import { LMS_ROUTE_PERMISSIONS, type LmsRoutePermission } from "@/platform/auth/permissions/lms-permission-catalog";
import { STUDENT_PREVIEW_PERMISSION } from "@/platform/auth/permissions/workspace-capability-projection";
import { teacherPath } from "@/platform/workspaces/workspace-paths";

type NavigationItem = {
  path?: string;
  children?: NavigationItem[];
};

type NavigationGroup<Item extends NavigationItem> = {
  items: Item[];
};

/** Pages routed outside the LMS shell (own row in ROUTE_PERMISSION_MATRIX) that still need a sidebar entry. */
const STANDALONE_ROUTE_PERMISSIONS = { games: "lms.games.host", student: STUDENT_PREVIEW_PERMISSION } as const;
type NavigationPermission = LmsRoutePermission | (typeof STANDALONE_ROUTE_PERMISSIONS)[keyof typeof STANDALONE_ROUTE_PERMISSIONS];
const NAVIGATION_PERMISSIONS: Record<string, NavigationPermission> = { ...LMS_ROUTE_PERMISSIONS, ...STANDALONE_ROUTE_PERMISSIONS };

export function permissionForLmsPath(path: string): NavigationPermission | null {
  const normalized = normalizeLmsPath(path);
  const route = Object.keys(NAVIGATION_PERMISSIONS)
    .sort((left, right) => right.length - left.length)
    .find((candidate) => normalized === candidate || normalized.startsWith(`${candidate}/`));
  return route ? NAVIGATION_PERMISSIONS[route] : null;
}

/** With the server's answer a menu entry shows exactly when the route guard would let the person in. */
export function canNavigateToLmsPath(path: string, grantedPermissions: readonly string[] = [], deniedPermissions: readonly string[] = [], access: MyAccess | null = null) {
  const normalized = normalizeLmsPath(path);
  // "Xem như học sinh" opens the student portal, which the server does not decide about.
  if (access && normalized !== "student") {
    // The bare /teacher shows the teacher home.
    return isRouteOpen(teacherPath(normalized ? `/${normalized}` : "/home"), "TEACHER", { permissions: grantedPermissions, deniedPermissions }, access);
  }
  if (!normalized || normalized === "home" || normalized === "dashboard" || normalized === "help") return true;
  const permission = permissionForLmsPath(path);
  if (!permission) return false;
  return evaluatePermission({ permission, grantedPermissions, deniedPermissions });
}

function normalizeLmsPath(path: string) {
  const trimmed = path.split(/[?#]/, 1)[0]?.replace(/^\/+|\/+$/g, "") ?? "";
  return trimmed === "teacher" ? "" : trimmed.replace(/^teacher\//, "");
}

export function filterLmsNavigation<Group extends NavigationGroup<Item>, Item extends NavigationItem>(
  groups: readonly Group[],
  grantedPermissions: readonly string[] = [],
  deniedPermissions: readonly string[] = [],
  access: MyAccess | null = null,
): Group[] {
  return groups.flatMap((group) => {
    const items = filterItems(group.items, grantedPermissions, deniedPermissions, access);
    return items.length ? [{ ...group, items } as Group] : [];
  });
}

function filterItems<Item extends NavigationItem>(
  items: readonly Item[],
  grantedPermissions: readonly string[],
  deniedPermissions: readonly string[],
  access: MyAccess | null,
): Item[] {
  return items.flatMap((item) => {
    const children = item.children ? filterItems(item.children as Item[], grantedPermissions, deniedPermissions, access) : undefined;
    const allowed = item.path ? canNavigateToLmsPath(item.path, grantedPermissions, deniedPermissions, access) : Boolean(children?.length);
    if (!allowed) return [];
    return [{ ...item, ...(children ? { children } : {}) } as Item];
  });
}
