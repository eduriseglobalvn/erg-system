import type { FormEvent } from "react";

import { getAuthScope, getCurrentAccount } from "@/platform/auth/api/auth-storage";
import type { StoredAuthSession } from "@/platform/auth/api/auth-token-storage";
import { loginStudent } from "@/platform/auth/api/student-auth-storage";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";
import { isAuthOnlyRedirect, sanitizeLocalRedirect } from "@/platform/auth/utils/auth-redirects";
import { hasAdminLikeClaims } from "@/platform/auth/permissions/admin-like";
import { readMyAccess, refreshMyAccess } from "@/platform/auth/access/my-access-store";
import { isRouteOpen, workspaceOfPath } from "@/platform/auth/access/route-access";
import { projectVerifiedWorkspaces } from "@/platform/auth/permissions/workspace-capability-projection";
import { resolveWorkspaceLandingTarget } from "@/platform/auth/utils/access-denied";
import { canAccessPortal } from "@/platform/auth/utils/portal-access";
import { ApiClientError } from "@/lib/api-client";
import { rateLimitMessage } from "@/lib/api-client/errors";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import { resolveWorkspaceLocation, type Workspace } from "@/platform/workspaces/workspace-domain";
import type { TeacherAccount } from "@/platform/auth/types/auth-types";

type PortalKey = NonNullable<StoredAuthSession["portal"]>;
type AuthSession = ReturnType<typeof useAuthSession>;

/** Returns the seconds to wait when the server refused for too many attempts. */
export async function safely(auth: AuthSession, run: () => unknown | Promise<unknown>, onAccessDenied?: () => void): Promise<number | undefined> {
  try {
    await run();
    return undefined;
  } catch (error) {
    if (isAccessDeniedError(error) && onAccessDenied) {
      onAccessDenied();
      return undefined;
    }
    auth.setNotice({ tone: "error", message: getFriendlyAuthErrorMessage(error, "Không thể đăng nhập tài khoản này.") });
    return tooManyAttemptsSeconds(error);
  }
}

/** Keeps the login form locked while the next page loads; the limit frees it if that page never opens. */
const leavingPage = () => new Promise<void>((resolve) => window.setTimeout(resolve, 5_000));

export function handleLoginSubmit(
  event: FormEvent<HTMLFormElement>,
  auth: AuthSession,
  portal: PortalKey,
  redirect: string,
  navigateTo: (path: string) => void,
  options?: LoginRedirectOptions,
) {
  event.preventDefault();
  return safely(auth, async () => {
    const account = await auth.actions.login(portal);
    // Where the account lands depends on the screens the server opens for it.
    await refreshMyAccess();
    redirectAfterAuth(account ?? getCurrentAccount(portal), portal, redirect, navigateTo, options);
    await leavingPage();
  });
}

export function handleRegisterSubmit(
  event: FormEvent<HTMLFormElement>,
  auth: AuthSession,
  portal: PortalKey,
  redirect: string,
  navigateTo: (path: string) => void,
  options?: LoginRedirectOptions,
) {
  event.preventDefault();
  return safely(auth, async () => {
    const account = await auth.actions.register(portal);
    redirectAfterAuth(account ?? getCurrentAccount(portal), portal, redirect, navigateTo, options);
    await leavingPage();
  });
}

export async function handleStudentLoginSubmit(event: FormEvent<HTMLFormElement>, auth: AuthSession, redirect: string, navigateTo: (path: string) => void, setNotice: (notice: AuthSession["notice"]) => void): Promise<number | undefined> {
  event.preventDefault();
  try {
    const session = await loginStudent({ email: auth.loginForm.email, password: auth.loginForm.password, rememberMe: auth.rememberMe });
    setNotice({ tone: "success", message: `Chào ${session.name}, đang chuyển vào trang học sinh.` });
    navigateTo(redirect);
    await leavingPage();
    return undefined;
  } catch (error) {
    setNotice({ tone: "error", message: getFriendlyAuthErrorMessage(error, "Không thể đăng nhập tài khoản học sinh này.") });
    return tooManyAttemptsSeconds(error);
  }
}

export type LoginRedirectOptions = {
  hasExplicitRedirect?: boolean;
  session?: StoredAuthSession | null;
};

export function redirectAfterAuth(
  account: AuthSession["account"],
  portal: PortalKey,
  redirect: string,
  navigateTo: (path: string) => void,
  options: LoginRedirectOptions = {},
) {
  navigateTo(postLoginPath(account, portal, redirect, options));
}

/** Where a signed-in staff account goes: the page it asked for when it may open it, else its own landing. */
export function postLoginPath(account: AuthSession["account"], portal: PortalKey, redirect: string, options: LoginRedirectOptions = {}): string {
  const session = options.session ?? getAuthScope(portal).session;
  // A redirect the account may not open (e.g. a student sent to /teacher by an old link) falls back to its own landing.
  const destination = options.hasExplicitRedirect === false || !sessionCanOpen(redirect, session)
    ? resolveDefaultPostLoginRedirect(account, portal, session)
    : redirect;
  const targetPortal = portalForRedirect(destination, portal);
  const teacherSession = getAuthScope(targetPortal).session ?? session;
  // AMS has no portal key of its own, so it is judged by its workspace.
  const requiredWorkspace = workspaceOfPath(destination) === "AMS" ? "AMS" : undefined;
  const canAccessTarget = canAccessPortal({ portal: targetPortal, teacherAccount: account, teacherSession, requiredWorkspace });
  return canAccessTarget || isAuthOnlyRedirect(targetPortal, destination)
    ? destination
    : accessDeniedPath(targetPortal, account?.email ?? "", destination);
}

/** False only for a workspace route (/admin, /teacher, /student, /ams) the session may not open. */
export function sessionCanOpen(path: string, session: StoredAuthSession | null | undefined) {
  const workspace = workspaceOfPath(path);
  if (!workspace || !session) return true;
  return isRouteOpen(path, workspace, session, readMyAccess());
}

const ADMIN_BLOCKED_CODES = new Set(["ACCOUNT_LOCKED", "AUTH_ACCOUNT_LOCKED"]);
const TOO_MANY_CODES = new Set(["AUTH_TOO_MANY_ATTEMPTS", "RATE_LIMITED"]);

/** Whole minutes to wait from the retry seconds in the error details; 0 when there are none. */
function retryMinutes(details: unknown): number {
  const data = details as { retryAfterSeconds?: unknown; retry_after_seconds?: unknown } | null | undefined;
  const seconds = Number(data?.retryAfterSeconds ?? data?.retry_after_seconds);
  return seconds > 0 ? Math.ceil(seconds / 60) : 0;
}

/** Seconds until this account may try again after too many attempts; undefined for any other error. */
export function tooManyAttemptsSeconds(error: unknown): number | undefined {
  if (!(error instanceof ApiClientError) || error.status !== 429 || !TOO_MANY_CODES.has(error.code)) return undefined;
  const seconds = Number((error.details as { retryAfterSeconds?: unknown } | null | undefined)?.retryAfterSeconds);
  return seconds > 0 ? Math.ceil(seconds) : undefined;
}

export function getFriendlyAuthErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiClientError) {
    if (error.status === 0 || error.code === "NETWORK_ERROR" || error.code === "API_BASE_MISSING") {
      return "Chưa kết nối được máy chủ ERG. Vui lòng kiểm tra kết nối mạng rồi thử lại.";
    }
    if (ADMIN_BLOCKED_CODES.has(error.code)) return "Tài khoản đã bị khoá, liên hệ quản trị.";
    if (error.code === "ACCOUNT_TEMPORARILY_LOCKED" || error.status === 423) {
      return `Tạm khoá do sai nhiều lần, thử lại sau ${retryMinutes(error.details) || "ít"} phút hoặc nhờ giáo viên/quản trị mở khoá.`;
    }
    if (TOO_MANY_CODES.has(error.code)) {
      const minutes = retryMinutes(error.details);
      return `Bạn đã thử đăng nhập quá nhiều lần.${minutes ? ` Thử lại sau ${minutes} phút.` : " Vui lòng thử lại sau ít phút."}`;
    }
    // Any other 429 is load (nginx limit, AUTH_PASSWORD_HASH_BUSY), not this account's attempts.
    if (error.status === 429) return rateLimitMessage(error) ?? fallback;
    if (error.status === 401) return "Email, mã học sinh hoặc mật khẩu chưa đúng. Kiểm tra lại rồi thử lần nữa.";
    // The server text names the limit (4 devices for a student) and what to do next.
    if (error.code === "DEVICE_LIMIT_EXCEEDED") return error.message || "Tài khoản đang đăng nhập trên quá nhiều thiết bị. Hãy đăng xuất ở một thiết bị cũ, hoặc nhờ giáo viên chủ nhiệm duyệt thiết bị này.";
    if (error.code === "AUTH_LOGIN_IN_PROGRESS") return "Một tab khác đang xử lý đăng nhập cho tài khoản này. Vui lòng chờ một chút rồi thử lại.";
    return error.message || fallback;
  }
  if (error instanceof TypeError && error.message.toLowerCase().includes("fetch")) {
    return "Chưa kết nối được máy chủ ERG. Vui lòng kiểm tra kết nối mạng rồi thử lại.";
  }
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}

export function googleEmailFromIdToken(idToken?: string) {
  if (!idToken || typeof window === "undefined") return "";
  try {
    const payload = idToken.split(".")[1];
    if (!payload) return "";
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const claims = JSON.parse(window.atob(padded)) as { email?: unknown };
    return typeof claims.email === "string" ? claims.email : "";
  } catch {
    return "";
  }
}

export function sanitizeRedirect(value: string | null, fallback = "/") {
  return !value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") ? fallback : value;
}

export function defaultPortalRedirect(portal: PortalKey) {
  if (portal === "lcms") return "/admin";
  if (portal === "lms") return teacherPath("/home");
  return "/";
}

export function resolveDefaultPostLoginRedirect(
  account: TeacherAccount | null | undefined,
  portal: PortalKey,
  session: StoredAuthSession | null = getAuthScope(portal).session,
) {
  // Keep the dedicated portal defaults for an explicit Admin/Student login;
  // workspace inference is needed for the shared LMS login only.
  // An account the server gives no admin home goes on to its own first screen instead.
  if ((portal === "lcms" || portal === "admin" || portal === "elearning") && (!readMyAccess() || sessionCanOpen(defaultPortalRedirect(portal), session))) {
    return defaultPortalRedirect(portal);
  }

  const preferredWorkspace = preferredWorkspaceForLogin(portal, account, session);
  const workspaces = projectVerifiedWorkspaces({
    workspaces: session?.workspaces,
    roles: session?.roles,
    permissions: session?.permissions,
    deniedPermissions: session?.deniedPermissions,
    portals: session?.portals,
  });
  const landingTarget = resolveWorkspaceLandingTarget({
    preferredWorkspace,
    workspaces,
    roles: session?.roles,
    permissions: session?.permissions,
    deniedPermissions: session?.deniedPermissions,
    portals: session?.portals,
    access: readMyAccess(),
  });

  return landingTarget?.path ?? defaultPortalRedirect(portal);
}

export function accessDeniedPath(portal: PortalKey, email: string, redirect: string) {
  return `/access-denied?${new URLSearchParams({ portal, email, redirect }).toString()}`;
}

function preferredWorkspaceForLogin(
  portal: PortalKey,
  account: TeacherAccount | null | undefined,
  session: StoredAuthSession | null,
): Workspace | undefined {
  if (portal === "lcms" || portal === "admin") return "ADMIN";
  if (portal === "elearning") return "STUDENT";

  const workspaces = projectVerifiedWorkspaces({
    workspaces: session?.workspaces,
    roles: session?.roles,
    permissions: session?.permissions,
    deniedPermissions: session?.deniedPermissions,
    portals: session?.portals,
  });
  // On the ams host, anyone who may use AMS lands there, admins included.
  if (workspaces.includes("AMS") && typeof window !== "undefined") {
    const here = resolveWorkspaceLocation(window.location);
    if (here.kind === "workspace" && here.workspace === "AMS") return "AMS";
  }

  const adminLike = account?.role === "admin" || hasAdminLikeClaims(session?.permissions);

  if (adminLike) return "ADMIN";
  // An account with the admin gate lands there first (super admin has only "*", PDT also holds teacher access).
  if (workspaces.includes("ADMIN")) return "ADMIN";
  if (workspaces.includes("TEACHER")) return "TEACHER";
  if (workspaces.includes("STUDENT")) return "STUDENT";
  return undefined;
}

function portalForRedirect(redirect: string, fallback: PortalKey): PortalKey {
  // Path only: with "?tab=..." attached no workspace matched, and a student was refused their own page.
  const workspace = workspaceOfPath(sanitizeLocalRedirect(redirect) ?? redirect);
  if (workspace === "ADMIN") return "lcms";
  if (workspace === "TEACHER") return "lms";
  if (workspace === "STUDENT") return "elearning";
  return fallback;
}

function isAccessDeniedError(error: unknown) {
  if (!(error instanceof ApiClientError)) return false;
  if (ADMIN_BLOCKED_CODES.has(error.code)) return false;
  const code = error.code.toLowerCase();
  return error.status === 403 || code.includes("forbidden") || code.includes("denied") || code.includes("permission");
}
