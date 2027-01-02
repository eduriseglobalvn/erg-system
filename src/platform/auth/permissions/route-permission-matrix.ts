import { ADMIN_CONTENT_ROUTE_PATHS, ADMIN_ENTERPRISE_CONNECTORS_PATH, ADMIN_LEARNING_STANDARDS_PATH, crmPaths, lcmsWorkspacePaths, lmsPaths } from "@/platform/auth/permissions/portal-route-registry";
import { LMS_ROUTE_PERMISSIONS, type LmsRoutePermission } from "@/platform/auth/permissions/lms-permission-catalog";
import type { Workspace } from "@/platform/workspaces/workspace-domain";
import { adminPath, studentPath, teacherPath } from "@/platform/workspaces/workspace-paths";

export type PermissionAction = "read" | "create" | "update" | "delete" | "manage" | "assign" | "publish" | "submit" | "launch" | "send" | "self" | "approve" | "moderate";

/** Permission names published by the BE permission catalog/runtime bindings. */
export type RoutePermission =
  | LmsRoutePermission
  | "lms.admin"
  | "support.ticket.manage"
  | "lms.school.read"
  | "lms.school.create"
  | "lms.school.update"
  | "lms.school.archive"
  | "lms.scope.read"
  | "lms.student.manage"
  | "lms.games.play"
  | "lms.games.host"
  | "lms.subject.manage"
  | "lms.enrollment.manage"
  | "lms.quiz.read"
  | "lms.quiz.create"
  | "lms.quiz.publish"
  | "lms.progress.read"
  | "content.manage"
  | "content.lifecycle.submit"
  | "content.lifecycle.approve"
  | "content.lifecycle.publish"
  | "content.lifecycle.archive"
  | "content.lifecycle.rollback"
  | "curriculum.manage"
  | "documents.manage"
  | "media.upload"
  | "media.delete"
  | "users.manage"
  | "operations.manage"
  | "platform.read"
  | "rbac.permission.read"
  | "rbac.role.read"
  | "rbac.role.assign"
  | "rbac.role.manage"
  | "audit.read"
  | "crm.school.read"
  | "crm.analytics.read"
  | "crm.deal.manage"
  | "seo.manage"
  | "crm.workspace.access"
  | "users.activity.read"
  | "elearning.assignment.read_self"
  | "elearning.student.preview"
  | "learning.outcomes.read"
  | "learning.outcomes.manage"
  | "learning.outcomes.issue_certificate"
  | "learning.standards.read"
  | "learning.standards.manage"
  | "learning.standards.launch"
  | "enterprise.connectors.read"
  | "enterprise.connectors.manage"
  | "enterprise.connectors.sync"
  | "ams.read"
  | "ams.manage"
  | "ams.delete"
  | "ams.finance"
  | "ams.admin"
  | "ams.asset.read"
  | "ams.asset.manage"
  | "ams.lot.manage"
  | "ams.movement.manage"
  | "ams.depreciation.read"
  | "ams.chart.cost"
  | "ams.depreciation.export"
  | "ams.settings.manage"
  | "ams.activity.read";

export type RoutePermissionEntry = {
  readonly path: string;
  readonly workspace: Workspace;
  readonly resource: string;
  readonly action: PermissionAction;
  readonly permission: RoutePermission;
  /** Extra permissions that also open the route (any-of with `permission`). */
  readonly alternatePermissions?: readonly RoutePermission[];
  /** Deeper paths (e.g. `/teacher/notifications/:id`) inherit this row even without rows of their own. */
  readonly matchChildren?: boolean;
};

/** Every permission that opens the route: `permission` or any alternate. */
export function routeAcceptedPermissions(entry: RoutePermissionEntry): readonly RoutePermission[] {
  return [entry.permission, ...(entry.alternatePermissions ?? [])];
}

const ADMIN_CONTENT_PERMISSIONS: Record<string, Pick<RoutePermissionEntry, "resource" | "action" | "permission">> = {
  "/admin/content": { resource: "content", action: "manage", permission: "content.manage" },
  "/admin/content/structure": { resource: "content-structure", action: "manage", permission: "content.manage" },
  "/admin/content/resources": { resource: "resource", action: "read", permission: "lms.resource.read" },
  "/admin/content/quiz-bank": { resource: "quiz", action: "read", permission: "lms.quiz.read" },
  "/admin/content/quiz-editor": { resource: "quiz", action: "create", permission: "lms.quiz.create" },
};

const ADMIN_EXTRA_PERMISSIONS: Record<string, Pick<RoutePermissionEntry, "resource" | "action" | "permission" | "alternatePermissions" | "matchChildren">> = {
  "question-types": { resource: "quiz", action: "read", permission: "lms.quiz.read" },
  "settings/permissions": { resource: "permission", action: "read", permission: "rbac.permission.read" },
  "settings/roles": { resource: "role", action: "read", permission: "rbac.role.read" },
  access: { resource: "role", action: "read", permission: "rbac.role.read" },
  "settings/audit-log": { resource: "audit", action: "read", permission: "audit.read" },
  employees: { resource: "user", action: "manage", permission: "users.manage" },
  "employees/access-logs": { resource: "user.audit", action: "read", permission: "users.activity.read" },
  "learning-outcomes": { resource: "learning-outcomes", action: "manage", permission: "learning.outcomes.manage" },
  // Own inbox (children: $notificationId). Senders without lms.admin land here after composing, so the send permission opens it too;
  // requests to approve wait there, so approvers (the director) open it as well.
  notifications: { resource: "notification", action: "read", permission: "lms.admin", alternatePermissions: ["notification.campaign.send", "timekeeping.approve"], matchChildren: true },
  // Children: /admin/notifications/compose/$campaignId.
  "notifications/compose": { resource: "notification.campaign", action: "send", permission: "notification.campaign.send", matchChildren: true },
  // Lich day (LD F1): xem lich, xep lich (tao hoac sua), bang tong, cai dat di chuyen giua truong.
  calendar: { resource: "schedule", action: "read", permission: "lms.schedule.read", alternatePermissions: ["lms.admin"] },
  "calendar/schedule": { resource: "schedule", action: "create", permission: "lms.schedule.create", alternatePermissions: ["lms.schedule.update"] },
  "calendar/overview": { resource: "schedule", action: "read", permission: "lms.schedule.read", alternatePermissions: ["lms.admin"] },
  // Ngay nghi & thu 7 (LD F12): lenh chay tren REST cham cong, nen cung quyen voi cham cong.
  "calendar/days-off": { resource: "timekeeping", action: "manage", permission: "timekeeping.manage" },
  "calendar/settings/travel": { resource: "schedule", action: "manage", permission: "lms.schedule.manage" },
  "calendar/settings/periods": { resource: "schedule", action: "manage", permission: "lms.schedule.manage" },
  "employees/timekeeping": { resource: "timekeeping", action: "manage", permission: "timekeeping.manage" },
  "employees/timesheet": { resource: "timekeeping", action: "manage", permission: "timekeeping.manage" },
  "employees/timekeeping-settings": { resource: "timekeeping", action: "manage", permission: "timekeeping.manage" },
  // Cong bao giang (CBG F1): bang cong tiet day va quan ly bao giang, quyen duyet cong.
  "employees/teaching-hours": { resource: "timekeeping", action: "approve", permission: "timekeeping.approve" },
  "training/lesson-reports": { resource: "timekeeping", action: "approve", permission: "timekeeping.approve" },
  "employees/teacher-absence": { resource: "timekeeping", action: "approve", permission: "timekeeping.approve" },
  // Student discussions: tenant admins moderate every class (scope is enforced by the backend).
  discussion: { resource: "discussion", action: "moderate", permission: "elearning.discussion.moderate" },
  chat: { resource: "chat", action: "manage", permission: "support.ticket.manage" },
  support: { resource: "support", action: "manage", permission: "support.ticket.manage" },
  leaderboard: { resource: "leaderboard", action: "manage", permission: "elearning.leaderboard.manage" },
  "self-practice": { resource: "self-practice", action: "manage", permission: "curriculum.manage" },
};

function adminEntry(path: string): RoutePermissionEntry {
  const legacyPath = path.replace(/^\/+|\/+$/g, "");
  const normalizedPath = canonicalAdminRoutePath(`/${legacyPath}`);
  const contentPermission = ADMIN_CONTENT_PERMISSIONS[normalizedPath];
  if (contentPermission) return { path: normalizedPath, workspace: "ADMIN", ...contentPermission };

  const extraPermission = ADMIN_EXTRA_PERMISSIONS[legacyPath];
  if (extraPermission) return { path: normalizedPath, workspace: "ADMIN", ...extraPermission };

  if (legacyPath.startsWith("schools")) {
    const action = legacyPath.includes("imports") || legacyPath.includes("reviews") ? "update" : "read";
    return { path: normalizedPath, workspace: "ADMIN", resource: "school", action, permission: action === "update" ? "lms.school.update" : "lms.school.read" };
  }
  if (legacyPath === "quiz-bank" || legacyPath === "quiz-editor") {
    return { path: normalizedPath, workspace: "ADMIN", resource: "quiz", action: legacyPath === "quiz-editor" ? "create" : "read", permission: legacyPath === "quiz-editor" ? "lms.quiz.create" : "lms.quiz.read" };
  }
  if (legacyPath.startsWith("setting/")) {
    return { path: normalizedPath, workspace: "ADMIN", resource: "platform", action: "read", permission: "platform.read" };
  }
  return { path: normalizedPath, workspace: "ADMIN", resource: "admin", action: "manage", permission: "lms.admin" };
}

function permissionMetadata(permission: LmsRoutePermission): Pick<RoutePermissionEntry, "resource" | "action"> {
  const parts = permission.split(".");
  return { resource: parts.slice(1, -1).join(".") || parts[0], action: (parts.at(-1) ?? "read") as PermissionAction };
}

function teacherEntry(path: string): RoutePermissionEntry {
  const route = path.replace(/^\/+|\/+$/g, "") as keyof typeof LMS_ROUTE_PERMISSIONS;
  const permission = LMS_ROUTE_PERMISSIONS[route] as LmsRoutePermission;
  return { path: teacherPath(`/${route}`), workspace: "TEACHER", ...permissionMetadata(permission), permission };
}

function crmEntry(path: string): RoutePermissionEntry {
  return {
    path: `/${path}`,
    workspace: "CRM",
    resource: "crm",
    action: "read",
    permission: "crm.workspace.access",
  };
}

const STUDENT_PREVIEW_ALTERNATES: readonly RoutePermission[] = ["elearning.student.preview"];

// AMS (IT asset portal). Longest path wins, so the narrower rows below override the /ams base row.
// `permission` is the older wide name, `alternate` the name per action that newer roles hold.
const amsEntry = (path: string, permission: RoutePermission, resource: string, action: PermissionAction = "read", alternate?: RoutePermission): RoutePermissionEntry =>
  ({ path, workspace: "AMS", resource, action, permission, matchChildren: true, ...(alternate ? { alternatePermissions: [alternate] } : {}) });
const AMS_ENTRIES: readonly RoutePermissionEntry[] = [
  amsEntry("/ams", "ams.read", "ams", "read", "ams.asset.read"),
  amsEntry("/ams/depreciation", "ams.finance", "ams-finance", "read", "ams.depreciation.read"),
  amsEntry("/ams/investment", "ams.finance", "ams-finance", "read", "ams.chart.cost"),
  amsEntry("/ams/sheets", "ams.finance", "ams-finance", "read", "ams.depreciation.export"),
  amsEntry("/ams/roles", "ams.admin", "ams-admin", "manage", "ams.settings.manage"),
  amsEntry("/ams/catalog", "ams.admin", "ams-admin", "manage", "ams.settings.manage"),
  amsEntry("/ams/timekeeping", "timekeeping.self", "timekeeping", "self"),
  amsEntry("/ams/activity-log", "ams.admin", "ams-admin", "read", "ams.activity.read"),
  amsEntry("/ams/lots", "ams.manage", "ams-asset", "create", "ams.lot.manage"),
  amsEntry("/ams/assets/bulk-edit", "ams.manage", "ams-asset", "update", "ams.asset.manage"),
  amsEntry("/ams/handover", "ams.manage", "ams-movement", "create", "ams.movement.manage"),
  amsEntry("/ams/onboard", "ams.manage", "ams-asset", "create", "ams.lot.manage"),
  // Booking a machine onto a blank label (phone). /t/$token is public; its signed-in branch only reads the label.
  amsEntry("/ams/m/label", "ams.manage", "ams-asset", "create", "ams.lot.manage"),
  amsEntry("/t", "ams.read", "ams", "read", "ams.asset.read"),
];

export const ROUTE_PERMISSION_MATRIX: readonly RoutePermissionEntry[] = [
  { path: "/admin", workspace: "ADMIN", resource: "admin", action: "manage", permission: "lms.admin" },
  { path: "/admin/profile", workspace: "ADMIN", resource: "account.self", action: "read", permission: "lms.admin", alternatePermissions: ["account.self.read"] },
  ...ADMIN_CONTENT_ROUTE_PATHS.map((path) => ({
    ...(ADMIN_CONTENT_PERMISSIONS[path] ?? ADMIN_CONTENT_PERMISSIONS["/admin/content"]),
    path,
    workspace: "ADMIN" as const,
  })),
  ...lcmsWorkspacePaths.map(adminEntry),
  adminEntry("question-types"),
  { path: "/teacher", workspace: "TEACHER", resource: "dashboard", action: "read", permission: "lms.dashboard.read" },
  { path: "/teacher/exams/portable", workspace: "TEACHER", resource: "exam.portable", action: "launch", permission: "lms.quiz.read" },
  { path: "/teacher/downloads/desktop", workspace: "TEACHER", resource: "desktop.release", action: "read", permission: "lms.dashboard.read" },
  // notifications/$id and notifications/compose/$campaignId inherit their parent row.
  ...lmsPaths.map((path) => (path === "notifications" || path === "notifications/compose" ? { ...teacherEntry(path), matchChildren: true } : teacherEntry(path))),
  // Campaign detail (children: $campaignId): senders only, same permission as compose.
  { path: "/admin/notifications/sent", workspace: "ADMIN", resource: "notification.campaign", action: "send", permission: "notification.campaign.send", matchChildren: true },
  { path: "/teacher/notifications/sent", workspace: "TEACHER", resource: "notification.campaign", action: "send", permission: "notification.campaign.send", matchChildren: true },
  { path: "/student", workspace: "STUDENT", resource: "assignment", action: "read", permission: "elearning.assignment.read_self", alternatePermissions: STUDENT_PREVIEW_ALTERNATES },
  { path: "/student/exams/portable", workspace: "STUDENT", resource: "exam.portable", action: "launch", permission: "elearning.assignment.read_self", alternatePermissions: STUDENT_PREVIEW_ALTERNATES },
  { path: "/student/downloads/desktop", workspace: "STUDENT", resource: "desktop.release", action: "read", permission: "elearning.assignment.read_self", alternatePermissions: STUDENT_PREVIEW_ALTERNATES },
  // Classroom games: /student/games/$roomId inherits this row. Full-screen game, no portal shell.
  // Classroom games, teacher side: /teacher/games/new and /teacher/games/$roomId inherit this row.
  { path: "/teacher/games", workspace: "TEACHER", resource: "game", action: "launch", permission: "lms.games.host", matchChildren: true },
  { path: "/student/games", workspace: "STUDENT", resource: "game", action: "launch", permission: "lms.games.play", matchChildren: true, alternatePermissions: STUDENT_PREVIEW_ALTERNATES },
  { path: "/admin/learning-outcomes", workspace: "ADMIN", resource: "learning-outcomes", action: "manage", permission: "learning.outcomes.manage" },
  { path: ADMIN_LEARNING_STANDARDS_PATH, workspace: "ADMIN", resource: "learning-standards", action: "read", permission: "learning.standards.read" },
  { path: ADMIN_ENTERPRISE_CONNECTORS_PATH, workspace: "ADMIN", resource: "enterprise-connectors", action: "read", permission: "enterprise.connectors.read" },
  { path: "/teacher/learning-outcomes", workspace: "TEACHER", resource: "learning-outcomes", action: "read", permission: "learning.outcomes.read" },
  { path: "/student/learning-outcomes", workspace: "STUDENT", resource: "learning-outcomes", action: "read", permission: "learning.outcomes.read" },
  ...crmPaths.map(crmEntry),
  ...AMS_ENTRIES,
  // Help guide: anyone who can open the portal's home can read its guide.
  { path: "/admin/help", workspace: "ADMIN", resource: "help", action: "read", permission: "lms.admin" },
  { path: "/teacher/help", workspace: "TEACHER", resource: "help", action: "read", permission: "lms.dashboard.read" },
  { path: "/student/help", workspace: "STUDENT", resource: "help", action: "read", permission: "elearning.assignment.read_self", alternatePermissions: STUDENT_PREVIEW_ALTERNATES },
  { path: "/seo/help", workspace: "CRM", resource: "help", action: "read", permission: "crm.workspace.access" },
];

const sortedMatrix = [...ROUTE_PERMISSION_MATRIX].sort((left, right) => right.path.length - left.path.length);
const nestedRoutePrefixes = new Set(
  sortedMatrix
    .filter((entry) => entry.path !== "/admin" && (entry.matchChildren || sortedMatrix.some((candidate) => candidate.path.startsWith(`${entry.path}/`))))
    .map((entry) => entry.path),
);

export function routePermissionForPath(pathname: string, workspace: Workspace): RoutePermissionEntry | undefined {
  const rawPath = normalizePath(pathname);
  const explicitWorkspace = rawPath.match(/^\/(admin|teacher|student|crm|ams)(?:\/|$)/)?.[1];
  const expectedWorkspacePrefix = workspace.toLowerCase();
  if (explicitWorkspace && explicitWorkspace !== expectedWorkspacePrefix) return undefined;
  const path = workspace === "ADMIN"
    ? canonicalAdminRoutePath(rawPath)
    : workspace === "TEACHER"
      ? teacherPath(rawPath)
      : workspace === "STUDENT"
        ? studentPath(rawPath)
        : rawPath;
  return sortedMatrix.find((entry) =>
    entry.workspace === workspace && (entry.path === path || (nestedRoutePrefixes.has(entry.path) && path.startsWith(`${entry.path}/`))),
  );
}

export function isProtectedWorkspacePath(pathname: string) {
  const path = normalizePath(pathname);
  return ["/admin", "/teacher", "/student", "/crm", "/schools", "/users", "/employees", "/seo", "/home", "/dashboard", "/homework", "/calendar", "/score", "/attendance", "/reports", "/admin/learning-outcomes", "/teacher/learning-outcomes", "/student/learning-outcomes"].some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}

export function normalizePath(pathname: string) {
  const withoutQuery = pathname.split(/[?#]/, 1)[0] || "/";
  const normalized = `/${withoutQuery.replace(/^\/+|\/+$/g, "")}`;
  return normalized === "/" ? "/" : normalized;
}

export function matrixCompletenessGaps() {
  const expected = [
    ...lcmsWorkspacePaths.map((path) => canonicalAdminRoutePath(`/${path}`)),
    ...lmsPaths.map((path) => teacherPath(`/${path}`)),
    ...crmPaths.map((path) => `/${path}`),
    ...ADMIN_CONTENT_ROUTE_PATHS,
    "/admin",
    "/teacher",
    "/student",
    "/teacher/exams/portable",
    "/teacher/downloads/desktop",
    "/student/exams/portable",
    "/student/downloads/desktop",
  ];
  return expected.filter((path) => !ROUTE_PERMISSION_MATRIX.some((entry) => entry.path === path));
}

function canonicalAdminRoutePath(pathname: string) {
  const normalized = normalizePath(pathname);
  if (normalized === "/admin" || normalized.startsWith("/admin/")) return normalized;
  const contentSegment = ["resources", "quiz-bank", "quiz-editor"].find(
    (segment) => normalized === `/${segment}` || normalized.startsWith(`/${segment}/`),
  );
  if (contentSegment) return `/admin/content/${contentSegment}${normalized.slice(contentSegment.length + 1)}`;
  return adminPath(normalized);
}
