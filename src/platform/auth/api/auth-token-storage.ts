import { getPersistedJsonValue, removePersistedJsonValue, setPersistedJsonValue } from "@/stores/persisted-store";
import { hasAdminLikeClaims } from "@/platform/auth/permissions/admin-like";
import { isAmsHost, type Workspace } from "@/platform/workspaces/workspace-domain";
import { AUTH_BYPASS_ENABLED, DEFAULT_BYPASS_SESSION } from "@/platform/auth/config/auth-bypass";

export type StoredAuthSession = {
  accountEmail?: string;
  accessToken?: string;
  loggedInAt?: string;
  refreshToken?: string;
  tenantId?: string;
  expiresAt?: string;
  permissions?: string[];
  deniedPermissions?: string[];
  roles?: string[];
  /** Canonical capabilities projected by the verified backend session. */
  workspaces?: Workspace[];
  portal?: "admin" | "crm" | "lcms" | "lms" | "elearning";
  portals?: Array<"admin" | "crm" | "lcms" | "lms" | "elearning" | "*">;
};

export type StoredAuthIdentity = StoredAuthSession & {
  accountId: string;
  rememberMe: boolean;
};

export const TEACHER_LOCAL_SESSION_KEY = "erg-learning.session";
export const TEACHER_TEMP_SESSION_KEY = "erg-learning.session.temp";
export const STUDENT_LOCAL_SESSION_KEY = "erg-learning.student-session";
export const STUDENT_TEMP_SESSION_KEY = "erg-learning.student-session.temp";
export const AUTH_SESSION_FALLBACK_MAX_AGE_MS = 12 * 60 * 60 * 1000;
export const AUTH_SESSION_STORAGE_CHANGED_EVENT = "erg-auth-session-storage-changed";

/** "Xem như học sinh": this tab signs in as the class's test student; staff sessions stay stored but hidden. */
export const PREVIEW_STUDENT_KEY = "erg-learning.preview-student";

/**
 * `entered` marks the other use of this slot, "Vào hộ tài khoản": a system administrator working inside someone else's
 * account in this tab. `label` is then that person's name and `returnTo` where the administrator came from.
 */
export type PreviewStudentState = { classId: string; label: string; session?: StoredAuthIdentity; entered?: { returnTo: string } };

let teacherSessionSnapshot: StoredAuthIdentity | null = null;

function canUseStorage() {
  return typeof window !== "undefined";
}

function parseJson<T>(value: string | null, fallback: T) {
  if (!value) return fallback;

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function hasStoredAuthCredential(session: StoredAuthSession | null | undefined): session is StoredAuthSession {
  if (!session) return false;
  if (!session.accessToken) return false;

  const expiresAt = readSessionExpiry(session);
  if (expiresAt && expiresAt <= Date.now()) {
    return false;
  }

  if (!expiresAt) {
    const loggedInAt = parseDate(session.loggedInAt);
    if (!loggedInAt) return false;
    if (loggedInAt + AUTH_SESSION_FALLBACK_MAX_AGE_MS <= Date.now()) return false;
  }

  return true;
}

export function setTeacherSessionSnapshot(session: StoredAuthIdentity) {
  teacherSessionSnapshot = session;
}

export function clearTeacherSessionSnapshot() {
  teacherSessionSnapshot = null;
}

export function readTeacherSessionSnapshot() {
  return teacherSessionSnapshot;
}

export function readPreviewStudentState(): PreviewStudentState | null {
  if (!canUseStorage()) return null;
  return parseJson<PreviewStudentState | null>(window.sessionStorage.getItem(PREVIEW_STUDENT_KEY), null);
}

/** Enter preview mode; the next writeStoredAuthIdentity stores the test student's session in this slot. */
export function beginPreviewStudent(classId: string, label: string) {
  window.sessionStorage.setItem(PREVIEW_STUDENT_KEY, JSON.stringify({ classId, label } satisfies PreviewStudentState));
}

/** Enter someone else's account in this tab; the next writeStoredAuthIdentity stores their session in the slot. */
export function beginEnteredAccount(name: string, returnTo: string) {
  window.sessionStorage.setItem(PREVIEW_STUDENT_KEY, JSON.stringify({ classId: "", entered: { returnTo }, label: name } satisfies PreviewStudentState));
}

export function endPreviewStudent() {
  if (canUseStorage()) window.sessionStorage.removeItem(PREVIEW_STUDENT_KEY);
}

/** `own` reads the sign-in under "Xem như học sinh": the tab's real one. */
export function readStoredAuthSession(portal?: StoredAuthSession["portal"], own?: boolean): StoredAuthSession | null {
  if (!canUseStorage()) return null;

  if (!portal) {
    return readStoredAuthSession(resolveCurrentPortal(), own);
  }

  const preview = !own && readPreviewStudentState();
  if (preview) return hasStoredAuthCredential(preview.session) ? preview.session : null;

  const teacherSessions = [
    teacherSessionSnapshot,
    legacyPersistentSession<StoredAuthSession>(TEACHER_LOCAL_SESSION_KEY),
    parseJson<StoredAuthSession | null>(window.sessionStorage.getItem(portalSessionKey(TEACHER_TEMP_SESSION_KEY, "crm")), null),
    parseJson<StoredAuthSession | null>(window.sessionStorage.getItem(portalSessionKey(TEACHER_TEMP_SESSION_KEY, "admin")), null),
    parseJson<StoredAuthSession | null>(window.sessionStorage.getItem(portalSessionKey(TEACHER_TEMP_SESSION_KEY, "lms")), null),
    parseJson<StoredAuthSession | null>(window.sessionStorage.getItem(portalSessionKey(TEACHER_TEMP_SESSION_KEY, "lcms")), null),
  ].filter(hasStoredAuthCredential);

  const studentSessions = [
    parseJson<StoredAuthSession | null>(window.sessionStorage.getItem(STUDENT_TEMP_SESSION_KEY), null),
  ].filter(hasStoredAuthCredential);

  if (portal === "elearning") {
    // The canonical /student route may reuse a teacher/admin credential.
    // Workspace guards and the backend still enforce the actual entitlement.
    return studentSessions.find((session) => session.portal === "elearning") ?? studentSessions[0] ?? teacherSessions[0] ?? (AUTH_BYPASS_ENABLED ? DEFAULT_BYPASS_SESSION : null);
  }

  return teacherSessions.find((session) => sessionMatchesRequestedPortal(session, portal)) ?? (AUTH_BYPASS_ENABLED ? DEFAULT_BYPASS_SESSION : null);
}

export function getStoredAccessToken(portal?: StoredAuthSession["portal"]) {
  return readStoredAuthSession(portal)?.accessToken;
}

/**
 * True when another tab has rotated the remembered sign-in since this tab got its access token. The server keeps one
 * access token per session, so that rotation ended this tab's token even though it has not expired (#410).
 */
export function isStoredAccessTokenSuperseded(portal?: StoredAuthSession["portal"]) {
  const own = readStoredAuthSession(portal) as Partial<StoredAuthIdentity> | null;
  if (!own?.rememberMe || !own.refreshToken) return false;
  const remembered = legacyPersistentSession<StoredAuthIdentity>(TEACHER_LOCAL_SESSION_KEY);
  return Boolean(remembered?.refreshToken) && remembered?.accountId === own.accountId && remembered?.refreshToken !== own.refreshToken;
}

export function readStoredRefreshSession(portal?: StoredAuthSession["portal"]): StoredAuthIdentity | null {
  if (!canUseStorage()) return null;

  const targetPortal = portal ?? resolveCurrentPortal();
  const session = readRawStoredAuthSession(targetPortal);
  if (!session?.refreshToken) return null;

  return session;
}

export function updateStoredAuthSessionTokens(
  portal: StoredAuthSession["portal"],
  tokens: {
    accessToken: string;
    expiresAt?: string;
    refreshToken?: string;
  },
) {
  if (!tokens.accessToken) return null;

  const student = portal === "elearning" ? readStudentRefreshSession() : null;
  if (student) {
    const { accountId: _accountId, ...rest } = student;
    persistStudentSession({ ...rest, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken ?? rest.refreshToken, expiresAt: tokens.expiresAt ?? rest.expiresAt });
    return student;
  }

  const session = readStoredRefreshSession(portal) ?? readRawStoredAuthSession(portal);
  if (!session) return null;

  const nextSession: StoredAuthIdentity = {
    ...session,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken ?? session.refreshToken,
    expiresAt: tokens.expiresAt ?? session.expiresAt,
  };

  writeStoredAuthIdentity(nextSession);
  return nextSession;
}

export function clearStoredAuthSessions() {
  // Signing out of the test student only leaves preview; the staff sign-in stays.
  if (readPreviewStudentState()) {
    endPreviewStudent();
    window.dispatchEvent(new CustomEvent(AUTH_SESSION_STORAGE_CHANGED_EVENT, { detail: null }));
    return;
  }
  clearTeacherSessionSnapshot();
  if (!canUseStorage()) return;

  removePersistedJsonValue(TEACHER_LOCAL_SESSION_KEY);
  window.sessionStorage.removeItem(TEACHER_TEMP_SESSION_KEY);
  for (const portal of ["admin", "crm", "lms", "lcms"] as const) {
    removePersistedJsonValue(portalSessionKey(TEACHER_LOCAL_SESSION_KEY, portal));
    window.sessionStorage.removeItem(portalSessionKey(TEACHER_TEMP_SESSION_KEY, portal));
  }
  window.dispatchEvent(new CustomEvent(AUTH_SESSION_STORAGE_CHANGED_EVENT, { detail: null }));
}

const LEGACY_SSO_COOKIE = "erg_sso";
const STUDENT_OPT_IN_KEY = "erg-remember-opt-in";

/**
 * Once per browser: students who signed in on the staff form before 22/12/2026 were remembered by its pre-ticked box, so the
 * next class on a school computer opened their account. Forgets those; an open tab stays signed in until it closes.
 */
function forgetPreTickedStudents() {
  if (getPersistedJsonValue<boolean>(STUDENT_OPT_IN_KEY, false)) return;
  setPersistedJsonValue(STUDENT_OPT_IN_KEY, true);
  const studentOnly = (session: StoredAuthIdentity | null) => session?.portals?.join() === "elearning" || session?.workspaces?.join() === "STUDENT";
  if (studentOnly(legacyPersistentSession<StoredAuthIdentity>(TEACHER_LOCAL_SESSION_KEY))) removePersistedJsonValue(TEACHER_LOCAL_SESSION_KEY);
  for (const portal of ["admin", "crm", "lms", "lcms"] as const) {
    const key = portalSessionKey(TEACHER_TEMP_SESSION_KEY, portal);
    const open = parseJson<StoredAuthIdentity | null>(window.sessionStorage.getItem(key), null);
    // The next token refresh would write the remembered copy back.
    if (open?.rememberMe && studentOnly(open)) window.sessionStorage.setItem(key, JSON.stringify({ ...open, rememberMe: false }));
  }
}

/** Startup purge of legacy bearer material (unscoped/student localStorage sessions, parent-domain cookie). The shared "remember me" session (refresh token only) stays. */
export function purgeLegacyAuthStorage() {
  if (!canUseStorage()) return;

  forgetPreTickedStudents();
  // Per-portal slots from the previous build.
  for (const portal of ["admin", "crm", "lms", "lcms"] as const) {
    removePersistedJsonValue(portalSessionKey(TEACHER_LOCAL_SESSION_KEY, portal));
  }

  const expired = `${LEGACY_SSO_COOKIE}=; path=/; max-age=0`;
  document.cookie = expired;
  const labels = window.location.hostname.split(".");
  for (let i = 0; i < labels.length - 1; i += 1) {
    document.cookie = `${expired}; domain=.${labels.slice(i).join(".")}`;
  }
}

/** Whose session this tab holds (staff account id, or the student's id), without the remembered sign-in other tabs share. */
export function currentTabAccountId(): string | undefined {
  if (!canUseStorage()) return undefined;
  const preview = readPreviewStudentState();
  if (preview) return preview.session?.accountId;
  const student = parseJson<StoredStudentSession | null>(window.sessionStorage.getItem(STUDENT_TEMP_SESSION_KEY), null);
  const slots = [TEACHER_TEMP_SESSION_KEY, ...(["admin", "crm", "lms", "lcms"] as const).map((portal) => portalSessionKey(TEACHER_TEMP_SESSION_KEY, portal))];
  const staff = teacherSessionSnapshot ?? slots.map((key) => parseJson<StoredAuthIdentity | null>(window.sessionStorage.getItem(key), null)).find((session) => session?.accountId);
  return staff?.accountId ?? student?.id ?? student?.email ?? undefined;
}

export function readStoredAuthIdentity(portal?: StoredAuthSession["portal"], own?: boolean) {
  return readRawStoredAuthSession(portal, own);
}

export function writeStoredAuthIdentity(session: StoredAuthIdentity) {
  writeRawStoredAuthSession(session);
  if (canUseStorage()) {
    window.dispatchEvent(new CustomEvent(AUTH_SESSION_STORAGE_CHANGED_EVENT, { detail: session }));
  }
}

export function portalSessionKey(baseKey: string, portal: Exclude<NonNullable<StoredAuthSession["portal"]>, "elearning">) {
  return `${baseKey}.${portal}`;
}

export function resolveCurrentPortal(): NonNullable<StoredAuthSession["portal"]> {
  if (!canUseStorage()) return "lms";

  const host = (window.location.hostname ?? "").toLowerCase();
  const pathname = (window.location.pathname ?? "").toLowerCase();
  if (host.startsWith("crm.")) return "crm";
  if (isAmsHost(host)) return "lms";
  if (host.startsWith("elearning.")) return "elearning";
  if (host.startsWith("lcms.")) return "lcms";
  if (host.startsWith("lms.")) return pathname.startsWith("/admin") ? "lcms" : "lms";
  if (pathname.startsWith("/crm")) return "crm";
  if (pathname.startsWith("/admin") || pathname.startsWith("/lcms")) return "lcms";
  // /student is a shared workspace route on the canonical LMS host. Keep
  // the teacher/admin credential selected until the route guard projects it.
  if (pathname.startsWith("/student")) return "lms";
  return "lms";
}

function sessionMatchesPortal(session: StoredAuthSession, portal: Exclude<NonNullable<StoredAuthSession["portal"]>, "elearning">) {
  if (session.portal === portal) return true;

  const portals = session.portals ?? [];
  if (portals.includes("*") || portals.includes(portal)) return true;

  return false;
}

function sessionMatchesRequestedPortal(session: StoredAuthSession, portal: Exclude<NonNullable<StoredAuthSession["portal"]>, "elearning">) {
  if (sessionMatchesPortal(session, portal)) return true;

  const portals = session.portals ?? [];
  const hasBackOfficeEntitlement =
    portals.includes("*") ||
    portals.includes("admin") ||
    portals.includes("lcms") ||
    hasAdminLikeClaims(session.permissions);

  if (hasBackOfficeEntitlement && (portal === "admin" || portal === "lcms")) {
    return true;
  }

  if (portal !== "lms" || !isSharedStudentPath()) return false;

  return session.portal === "admin" || session.portal === "lcms" || portals.includes("admin") || portals.includes("lcms");
}

function isSharedStudentPath() {
  const pathname = (window.location.pathname ?? "").toLowerCase();
  const host = (window.location.hostname ?? "").toLowerCase();
  return pathname.startsWith("/student") && !host.startsWith("elearning.");
}

function readRawStoredAuthSession(portal?: StoredAuthSession["portal"], own?: boolean): StoredAuthIdentity | null {
  if (!canUseStorage()) return null;

  const preview = !own && readPreviewStudentState();
  if (preview) return preview.session ?? null;

  const targetPortal = portal ?? resolveCurrentPortal();
  const remembered = legacyPersistentSession<StoredAuthIdentity>(TEACHER_LOCAL_SESSION_KEY);
  const candidates = [
    teacherSessionSnapshot,
    remembered,
    parseJson<StoredAuthIdentity | null>(window.sessionStorage.getItem(portalSessionKey(TEACHER_TEMP_SESSION_KEY, "crm")), null),
    parseJson<StoredAuthIdentity | null>(window.sessionStorage.getItem(portalSessionKey(TEACHER_TEMP_SESSION_KEY, "admin")), null),
    parseJson<StoredAuthIdentity | null>(window.sessionStorage.getItem(portalSessionKey(TEACHER_TEMP_SESSION_KEY, "lms")), null),
    parseJson<StoredAuthIdentity | null>(window.sessionStorage.getItem(portalSessionKey(TEACHER_TEMP_SESSION_KEY, "lcms")), null),
  ].filter((session): session is StoredAuthIdentity => Boolean(session?.accountId));

  if (targetPortal === "elearning") {
    // Refreshing a shared teacher/admin credential must update its original
    // portal slot; writeStoredAuthIdentity uses session.portal for that.
    return readStudentRefreshSession() ?? withNewestRefreshToken(candidates.find(canRefreshStudentViewerSession), remembered);
  }

  return withNewestRefreshToken(candidates.find((session) => sessionMatchesRequestedPortal(session, targetPortal)), remembered);
}

/** The remembered copy is shared by all tabs, so it holds the newest rotated token; this tab's snapshot may hold one another tab already used. */
function withNewestRefreshToken(session: StoredAuthIdentity | undefined, remembered: StoredAuthIdentity | null): StoredAuthIdentity | null {
  if (!session) return null;
  return remembered?.refreshToken && remembered.accountId === session.accountId ? { ...session, refreshToken: remembered.refreshToken } : session;
}

type StoredStudentSession = StoredAuthSession & { id?: string; email?: string; rememberMe?: boolean };

/** Access token stays in sessionStorage; "remember me" keeps only the refresh token across restarts. */
export function persistStudentSession(session: StoredStudentSession) {
  window.sessionStorage.setItem(STUDENT_TEMP_SESSION_KEY, JSON.stringify(session));
  if (session.rememberMe && session.refreshToken) setPersistedJsonValue(STUDENT_LOCAL_SESSION_KEY, { ...session, accessToken: undefined });
  else removePersistedJsonValue(STUDENT_LOCAL_SESSION_KEY);
  // Other tabs learn who signed in here (the account id only, never a token).
  window.dispatchEvent(new CustomEvent(AUTH_SESSION_STORAGE_CHANGED_EVENT, { detail: { accountId: session.id ?? session.email } }));
}

/** The student's own refresh credential. The remembered copy is shared by all tabs, so it holds the newest rotated token. */
function readStudentRefreshSession(): StoredAuthIdentity | null {
  const current = parseJson<StoredStudentSession | null>(window.sessionStorage.getItem(STUDENT_TEMP_SESSION_KEY), null);
  const remembered = legacyPersistentSession<StoredStudentSession>(STUDENT_LOCAL_SESSION_KEY);
  const session = current ?? remembered;
  if (!session?.refreshToken) return null;
  const sameStudent = Boolean(remembered?.refreshToken) && (!current || (remembered?.id ?? remembered?.email) === (current.id ?? current.email));
  return {
    ...session,
    accountId: session.id ?? session.email ?? "student",
    rememberMe: Boolean(session.rememberMe),
    refreshToken: sameStudent ? remembered?.refreshToken : session.refreshToken,
  };
}

function canRefreshStudentViewerSession(session: StoredAuthIdentity) {
  const workspaces = session.workspaces ?? [];
  const portals = session.portals ?? [];
  return workspaces.includes("STUDENT") || portals.includes("*") || portals.includes("elearning") || ["admin", "lcms", "lms"].includes(session.portal ?? "");
}

function writeRawStoredAuthSession(session: StoredAuthIdentity) {
  const preview = readPreviewStudentState();
  if (preview) {
    // Never remembered: the test student lives only in this tab.
    window.sessionStorage.setItem(PREVIEW_STUDENT_KEY, JSON.stringify({ ...preview, session: { ...session, rememberMe: false } }));
    return;
  }
  setTeacherSessionSnapshot(session);
  if (!canUseStorage()) return;

  const portal = session.portal && session.portal !== "elearning" ? session.portal : "lms";
  const tempKey = portalSessionKey(TEACHER_TEMP_SESSION_KEY, portal);

  window.sessionStorage.setItem(tempKey, JSON.stringify(session));
  // "Remember me": only the refresh token outlives the tab/PWA (access token stays in sessionStorage) and is exchanged on next start.
  if (session.rememberMe && session.refreshToken) setPersistedJsonValue(TEACHER_LOCAL_SESSION_KEY, { ...session, accessToken: undefined });
  else removePersistedJsonValue(TEACHER_LOCAL_SESSION_KEY);
}

function legacyPersistentSession<T>(key: string): T | null {
  if (import.meta.env.VITE_AUTH_MODE === "oidc-bff") return null;
  return getPersistedJsonValue<T | null>(key, null);
}

function readSessionExpiry(session: StoredAuthSession) {
  const storedExpiry = parseDate(session.expiresAt);
  if (storedExpiry) return storedExpiry;

  return readJwtExpiry(session.accessToken);
}

function parseDate(value?: string) {
  if (!value) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

function readJwtExpiry(token?: string) {
  const payload = token?.split(".")[1];
  if (!payload) return null;

  try {
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const decoded = window.atob(padded);
    const claims = JSON.parse(decoded) as { exp?: unknown };
    return typeof claims.exp === "number" ? claims.exp * 1000 : null;
  } catch {
    return null;
  }
}
