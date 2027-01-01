import type { MyAccess } from "@/platform/auth/access/my-access-types";
import { isRouteOpen } from "@/platform/auth/access/route-access";
import { evaluatePermission } from "@/platform/auth/permissions/permission-evaluator";
import { projectVerifiedWorkspaces } from "@/platform/auth/permissions/workspace-capability-projection";
import type { StoredAuthSession } from "@/platform/auth/api/auth-token-storage";
import { workspaceFromLegacyPortal } from "@/platform/workspaces/legacy-portal-compat";
import { WORKSPACES, type Workspace } from "@/platform/workspaces/workspace-domain";
import { sanitizeLocalRedirect } from "@/platform/auth/utils/auth-redirects";
import { legacyPortalFromWorkspace } from "@/platform/workspaces/legacy-portal-compat";

export type AccessDeniedWorkspaceTarget = {
  workspace: Workspace;
  path: string;
  label: string;
  description: string;
  permission: string;
};

type AccessDeniedClaims = {
  requestedPortal?: string | null;
  workspaces?: readonly Workspace[] | null;
  portals?: readonly string[] | null;
  roles?: readonly string[] | null;
  permissions?: readonly string[] | null;
  deniedPermissions?: readonly string[] | null;
  /** The server's access answer, when it is here. */
  access?: MyAccess | null;
};

const WORKSPACE_TARGETS: readonly AccessDeniedWorkspaceTarget[] = [
  {
    workspace: "ADMIN",
    path: "/admin",
    label: "Cổng quản trị",
    description: "Quản trị LMS, nội dung và phân quyền",
    permission: "lms.admin",
  },
  {
    workspace: "TEACHER",
    path: "/teacher",
    label: "Cổng giáo viên",
    description: "Lớp học, bài tập, điểm và lịch dạy",
    permission: "lms.dashboard.read",
  },
  {
    workspace: "STUDENT",
    path: "/student",
    label: "Cổng học sinh",
    description: "Khóa học, bài tập và kết quả cá nhân",
    permission: "elearning.assignment.read_self",
  },
  {
    workspace: "CRM",
    path: "/",
    label: "Cổng điều hành trung tâm",
    description: "Điều hành cơ hội và hoạt động trung tâm",
    permission: "crm.workspace.access",
  },
  {
    workspace: "AMS",
    path: "/ams",
    label: "Cổng thiết bị (AMS)",
    description: "Thiết bị, cấp phát, kiểm kê và chấm công",
    permission: "ams.read",
  },
] as const;

export function workspaceFromAccessDeniedPortal(value: string | null | undefined): Workspace | undefined {
  const normalized = value?.trim().toUpperCase();
  if (normalized && WORKSPACES.includes(normalized as Workspace)) return normalized as Workspace;
  return workspaceFromLegacyPortal(value ?? undefined);
}

export function accessDeniedWorkspaceLabel(value: string | null | undefined) {
  const workspace = workspaceFromAccessDeniedPortal(value);
  return WORKSPACE_TARGETS.find((target) => target.workspace === workspace)?.label ?? "khu vực này";
}

/**
 * The workspace's own home when the account may open it, else its first screen the server allows
 * (a role with two teacher screens has no teacher home). Undefined when nothing of the workspace opens.
 */
function openTarget(target: AccessDeniedWorkspaceTarget, claims: AccessDeniedClaims): AccessDeniedWorkspaceTarget | undefined {
  const { access } = claims;
  if (access && (target.workspace === "ADMIN" || target.workspace === "TEACHER" || target.workspace === "AMS")) {
    if (isRouteOpen(target.path, target.workspace, claims, access)) return target;
    const first = access.routes.allowed.find((route) => route.portal === target.workspace && isRouteOpen(route.path, target.workspace, claims, access));
    return first ? { ...target, path: first.path } : undefined;
  }
  const allowed = evaluatePermission({
    permission: target.permission,
    grantedPermissions: claims.permissions ?? [],
    deniedPermissions: claims.deniedPermissions ?? [],
  });
  return allowed ? target : undefined;
}

function openTargets(claims: AccessDeniedClaims): AccessDeniedWorkspaceTarget[] {
  const workspaces = resolveClaimedWorkspaces(claims);
  return WORKSPACE_TARGETS.flatMap((target) => (workspaces.includes(target.workspace) ? (openTarget(target, claims) ?? []) : []));
}

export function resolveAccessDeniedTargets(claims: AccessDeniedClaims): AccessDeniedWorkspaceTarget[] {
  const requestedWorkspace = workspaceFromAccessDeniedPortal(claims.requestedPortal);
  return openTargets(claims).filter((target) => target.workspace !== requestedWorkspace);
}

export function resolveWorkspaceLandingTarget(claims: AccessDeniedClaims & { preferredWorkspace?: Workspace }) {
  const eligible = openTargets(claims);

  if (claims.preferredWorkspace) {
    const preferred = eligible.find((target) => target.workspace === claims.preferredWorkspace);
    if (preferred) return preferred;
  }

  return eligible[0];
}

export function sanitizeAccessDeniedRedirect(value: string | null | undefined) {
  return sanitizeLocalRedirect(value) ?? "/";
}

export function portalKeyFromAccessDeniedValue(value: string): NonNullable<StoredAuthSession["portal"]> | undefined {
  if (value === "admin" || value === "crm" || value === "lcms" || value === "lms" || value === "elearning") return value;
  const workspace = workspaceFromAccessDeniedPortal(value);
  return workspace ? legacyPortalFromWorkspace(workspace) : undefined;
}

export function goBackFromAccessDenied(goHome: () => void) {
  if (typeof window !== "undefined" && window.history.length > 1) {
    window.history.back();
    return;
  }
  goHome();
}

function resolveClaimedWorkspaces({ workspaces, portals, permissions, deniedPermissions }: AccessDeniedClaims): Workspace[] {
  return projectVerifiedWorkspaces({
    workspaces,
    permissions,
    deniedPermissions,
    portals,
  });
}
