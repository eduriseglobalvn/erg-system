import { loadStudentErrorWording } from "@/lib/api-client/errors";
import { redirect } from "@tanstack/react-router";
import { createAuthRouteState, resolveAuthRouteAccess, type AuthRouteState } from "@/platform/auth/router/auth-route-context";
import { readStoredRefreshSession, resolveCurrentPortal } from "@/platform/auth/api/auth-token-storage";
import { getAuthScope, getCurrentAccount } from "@/platform/auth/api/auth-storage";
import { refreshStoredAuthSession } from "@/lib/api-client/refresh";
import { hasApiBase } from "@/lib/api-client";
import { buildRedirectPath } from "@/platform/auth/utils/auth-redirects";
import { isAmsHost, type Workspace } from "@/platform/workspaces/workspace-domain";
import { ensureMyAccess, readMyAccess } from "@/platform/auth/access/my-access-store";
import { isRouteOpen } from "@/platform/auth/access/route-access";
import { routeAcceptedPermissions, routePermissionForPath } from "@/platform/auth/permissions/route-permission-matrix";
import { getDesktopRuntime, isDesktopWorkspace } from "@/platform/desktop";
import { AUTH_BYPASS_ENABLED } from "@/platform/auth/config/auth-bypass";
import { ELEARNING_PORTAL_HOSTS, isPortalHost, shouldRedirectLocalPortal } from "@/config/portal-urls";
import { buildPortalHostUrl } from "@/app/router/portal-host-url";
import { resolveActivePortal } from "@/app/router/portal-host-resolution";
import { crmPaths } from "@/platform/auth/permissions/portal-route-registry";
import { isStudentOnlySession, misroutedStudentHome } from "@/platform/auth/permissions/student-only";
import { STUDENT_PREVIEW_PERMISSION } from "@/platform/auth/permissions/workspace-capability-projection";
import {
  canonicalLmsWorkspaceHostForRuntime,
  canonicalWorkspaceForPath,
  isCanonicalLmsWorkspaceHost,
} from "@/platform/workspaces/workspace-route";

export function enforceProtectedRoute(
  auth: AuthRouteState,
  location: { href: string },
  portal: string,
  permission: string,
): void {
  if (AUTH_BYPASS_ENABLED) return;
  const decision = resolveAuthRouteAccess(auth, { portal, permission });
  if (decision === "allow") return;
  const safeRedirect = safeLocationRedirect(location.href);
  throwAuthRedirect(decision, portal, safeRedirect, auth);
}

export function enforcePermissionRoute(
  auth: AuthRouteState,
  location: { href: string },
  permission: string,
): void {
  if (AUTH_BYPASS_ENABLED) return;
  const decision = resolveAuthRouteAccess(auth, { permission });
  if (decision === "allow") return;
  throwAuthRedirect(decision, "shared", safeLocationRedirect(location.href), auth);
}

/** Enforce the server's access answer for the paths it knows, the canonical route matrix for the others. */
export function enforceWorkspaceRoute(
  auth: AuthRouteState,
  location: { href: string; pathname?: string },
  workspace: Workspace,
): void {
  if (AUTH_BYPASS_ENABLED) return;
  if (getDesktopRuntime() === "tauri" && !isDesktopWorkspace(workspace)) {
    throwAuthRedirect("access-denied", workspace, safeLocationRedirect(location.href), auth);
  }
  const pathname = location.pathname ?? new URL(location.href, "https://erg.local").pathname;
  const entry = routePermissionForPath(pathname, workspace);
  const safeRedirect = safeLocationRedirect(location.href);
  if (!entry) {
    // A missing matrix row is a configuration/security failure, not a reason
    // to let a wildcard or platform role through an arbitrary route.
    throwAuthRedirect("access-denied", workspace, safeRedirect, auth);
  }
  const access = usesAccessAnswer(workspace) ? readMyAccess() : null;
  if (access) {
    const decision = resolveAuthRouteAccess(auth, { workspace });
    if (decision !== "allow") throwAuthRedirect(decision, workspace, safeRedirect, auth);
    if (isRouteOpen(pathname, workspace, auth, access)) return;
    throwAuthRedirect("access-denied", workspace, safeRedirect, auth);
  }
  const decisions = routeAcceptedPermissions(entry).map((permission) =>
    resolveAuthRouteAccess(auth, { workspace: previewStaffWorkspace(auth, workspace, permission), permission }));
  if (decisions.includes("allow")) return;
  throwAuthRedirect(decisions[0], workspace, safeRedirect, auth);
}

/** The student and CRM portals keep the matrix. */
const usesAccessAnswer = (workspace: Workspace) => workspace === "ADMIN" || workspace === "TEACHER" || workspace === "AMS";

// Staff preview of the student portal is granted by the preview permission, not a STUDENT workspace:
// a teacher/PĐT holds TEACHER (or ADMIN) plus elearning.student.preview and must still pass.
function previewStaffWorkspace(auth: AuthRouteState, workspace: Workspace, permission: string): Workspace {
  if (workspace !== "STUDENT" || permission !== STUDENT_PREVIEW_PERMISSION) return workspace;
  return auth.hasWorkspace("TEACHER") ? "TEACHER" : "ADMIN";
}

const CRM_ROUTE_PATHS: ReadonlySet<string> = new Set([...crmPaths.map((path) => `/${path}`), "/seo/help"]);

/** Workspace of a path served under `_authed`: /admin, /teacher, /student prefixes, or a CRM path (/seo...). */
export function authedWorkspaceForPath(pathname: string): Workspace | undefined {
  const crmPath = `/${pathname.replace(/^\/+|\/+$/g, "")}`;
  if (crmPath === "/ams" || crmPath.startsWith("/ams/")) return "AMS";
  return canonicalWorkspaceForPath(pathname) ?? (CRM_ROUTE_PATHS.has(crmPath) ? "CRM" : undefined);
}

/**
 * Admin/Teacher/Student only live on the canonical LMS host. Other ERG hosts are sent there
 * (full-page redirect, path/search/hash kept); any other host fails closed. CRM requires the CRM host.
 */
export function enforceCanonicalWorkspaceHost(location: { href: string; pathname?: string }, workspace: Workspace): void {
  if (typeof window === "undefined") return;
  if (workspace === "CRM") {
    // CRM is served from its own host and is never redirected to; any other host fails closed.
    if (resolveActivePortal() !== "crm") throwAuthRedirect("access-denied", workspace, safeLocationRedirect(location.href));
    return;
  }
  if (workspace === "AMS") {
    // AMS is served from the LMS host (/ams), dev hosts, or its own ams.* host; no redirect between them.
    if (isCanonicalLmsWorkspaceHost(window.location) || isAmsHost(window.location.hostname)) return;
    throwAuthRedirect("access-denied", workspace, safeLocationRedirect(location.href));
    return;
  }
  if (isCanonicalLmsWorkspaceHost(window.location)) return;
  // On the student host the dashboard is served at "/".
  if (workspace === "STUDENT" && isPortalHost(ELEARNING_PORTAL_HOSTS) && location.pathname?.replace(/\/+$/, "") === "/student") {
    throw redirect({ href: safeLocationRedirect(location.href).replace(/^\/student\/?/, "/"), replace: true });
  }
  const targetHost = canonicalLmsWorkspaceHostForRuntime();
  if (!shouldRedirectLocalPortal(targetHost)) {
    throwAuthRedirect("access-denied", workspace, safeLocationRedirect(location.href));
  }
  throw redirect({ href: buildPortalHostUrl(targetHost, safeLocationRedirect(location.href)), reloadDocument: true });
}

/**
 * The one guard for every converted workspace subtree (`_authed`): session + matrix permission,
 * then canonical host. Leaf routes declare `staticData.permission` for documentation/tests only;
 * the matrix lookup here stays the single source of truth.
 */
export function authedBeforeLoad({ context, location }: { context: { auth: AuthRouteState }; location: { href: string; pathname: string } }): void | Promise<void> {
  const workspace = authedWorkspaceForPath(location.pathname);
  if (!workspace) throwAuthRedirect("access-denied", "shared", safeLocationRedirect(location.href));
  // Not awaited: a small chunk with the Vietnamese wording of errors, wanted before a student's first error.
  if (location.pathname.startsWith("/student")) loadStudentErrorWording();
  const decide = (auth: AuthRouteState) => {
    enforceWorkspaceRoute(auth, location, workspace);
    enforceCanonicalWorkspaceHost(location, workspace);
  };
  const guard = (auth: AuthRouteState): void | Promise<void> => {
    const access = auth.authenticated && usesAccessAnswer(workspace) ? ensureMyAccess() : null;
    // The router shows its pending bar while this waits, never the denial page.
    return access instanceof Promise ? access.then(() => decide(auth)) : decide(auth);
  };
  // The app context is scoped to the portal of the page first loaded: after a full load of /admin it reads the lcms
  // scope and a learner (session stored under lms) looks signed out, on /admin and then on /student too. Judge the
  // learner by the stored session so the misrouted-student rule applies (BUG-A-046). Staff keep the refresh path.
  const stored = context.auth.authenticated ? null : storedAuthRouteState("lms");
  // Staff too when the page first loaded is outside the lms scope: the stored session is already valid (expired ones
  // are dropped on read), and going through a token refresh here raced the router and crashed the denial page.
  const usable = stored?.authenticated && (isStudentOnlySession(stored.workspaces) || resolveCurrentPortal() !== "lms") ? stored : null;
  return withFreshAuth(usable ?? context.auth, guard);
}

/** An expired access token with a stored refresh token is not a sign-out: refresh once before deciding with `run`. */
export function withFreshAuth<T>(auth: AuthRouteState, run: (auth: AuthRouteState) => T | Promise<T>): T | Promise<T> {
  if (!auth.authenticated && !AUTH_BYPASS_ENABLED && readStoredRefreshSession()?.refreshToken) {
    return refreshStoredAuthSession()
      .catch(() => null)
      .then((token) => run(token ? storedAuthRouteState() : auth));
  }
  return run(auth);
}

function storedAuthRouteState(portal = resolveCurrentPortal()) {
  return createAuthRouteState({ account: getCurrentAccount(portal), session: getAuthScope(portal).session, apiBacked: hasApiBase() });
}

/** A signed-in learner-only account outside the student portal goes to the student home (STU-02), never an error or onboarding page. */
export function redirectMisroutedStudent(auth: AuthRouteState, pathname: string): void {
  const home = auth.authenticated ? misroutedStudentHome(auth, pathname) : null;
  if (home) throw redirect({ to: home, replace: true });
}

function throwAuthRedirect(
  decision: ReturnType<typeof resolveAuthRouteAccess>,
  portal: string,
  safeRedirect: string,
  auth?: AuthRouteState,
): never {
  if (decision === "login") {
    throw redirect({ to: "/login", search: { redirect: safeRedirect } });
  }
  if (auth) redirectMisroutedStudent(auth, safeRedirect.split(/[?#]/, 1)[0]);
  if (decision === "onboarding") {
    throw redirect({ to: "/onboarding", search: { redirect: safeRedirect } });
  }
  throw redirect({ to: "/access-denied", search: { portal, redirect: safeRedirect } });
}

function safeLocationRedirect(href: string) {
  try {
    const url = new URL(href, "https://erg.local");
    return buildRedirectPath(url.pathname, url.search, url.hash);
  } catch {
    return "/";
  }
}
