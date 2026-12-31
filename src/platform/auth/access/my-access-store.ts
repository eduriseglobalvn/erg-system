import { apiRequest, hasApiBase } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { parseMyAccess, type MyAccess } from "@/platform/auth/access/my-access-types";
import { getAuthScope } from "@/platform/auth/api/auth-storage";
import { AUTH_SESSION_STORAGE_CHANGED_EVENT, readStoredAuthIdentity, resolveCurrentPortal, type StoredAuthSession } from "@/platform/auth/api/auth-token-storage";
import { isBffAuthEnabled } from "@/platform/auth/bff/auth-mode";
import { AUTH_BYPASS_ENABLED } from "@/platform/auth/config/auth-bypass";
import { isStudentOnlySession } from "@/platform/auth/permissions/student-only";
import { projectVerifiedWorkspaces } from "@/platform/auth/permissions/workspace-capability-projection";

/** Kept beside the tab's session, so a reload does not wait for the network. Holds permission names only, no token. */
const STORAGE_KEY = "erg-learning.my-access";
const REFRESH_AFTER_MS = 5 * 60_000;
/** Longest a page waits for the answer before the client matrix decides. */
const WAIT_LIMIT_MS = 8_000;

type Snapshot = { owner: string; loadedAt: number; access: MyAccess | null };
type Owner = { id: string; portal: StoredAuthSession["portal"] };

let snapshot: Snapshot | null = null;
let inFlight: { owner: string; request: Promise<MyAccess | null> } | null = null;
let listening = false;
const subscribers = new Set<() => void>();

/** Whose answer this tab needs; null when signed out, for learners (their portal keeps the matrix) and in dev bypass. */
function currentOwner(): Owner | null {
  if (typeof window === "undefined" || AUTH_BYPASS_ENABLED || !hasApiBase()) return null;
  // The cookie sign-in keeps no session here; every sign-in reloads the page, so memory belongs to one account.
  if (isBffAuthEnabled()) return { id: "cookie", portal: resolveCurrentPortal() };
  for (const portal of [resolveCurrentPortal(), "lms", "lcms", "crm"] as const) {
    const { accountId, session, tenantId } = getAuthScope(portal);
    // Between an ended access token and its refresh the session reads as null, but it is still the same person.
    const claims = session ?? readStoredAuthIdentity(portal);
    if (!claims || !accountId) continue;
    return isStudentOnlySession(projectVerifiedWorkspaces(claims)) ? null : { id: `${tenantId ?? ""}:${accountId}`, portal };
  }
  return null;
}

function snapshotOf(owner: string): Snapshot | null {
  if (snapshot?.owner === owner) return snapshot;
  if (isBffAuthEnabled()) return null;
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? "null") as Partial<Snapshot> | null;
    const access = stored?.owner === owner ? parseMyAccess(stored.access) : null;
    if (!access) return null;
    snapshot = { owner, loadedAt: Number(stored?.loadedAt) || 0, access };
    return snapshot;
  } catch {
    return null;
  }
}

function save(next: Snapshot) {
  snapshot = next;
  try {
    if (next.access && !isBffAuthEnabled()) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage full or blocked: the next page load asks again
  }
  for (const notify of subscribers) notify();
}

function forget() {
  snapshot = null;
  inFlight = null;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage blocked: nothing was kept
  }
  for (const notify of subscribers) notify();
}

function load(owner: Owner): Promise<MyAccess | null> {
  if (inFlight?.owner === owner.id) return inFlight.request;
  const request = apiRequest<unknown>(API_ENDPOINTS.iam.meAccess, { portal: owner.portal })
    .then(parseMyAccess, () => null)
    .then((access) => {
      // Signed out, or signed in as someone else, while the answer was on its way.
      if (inFlight?.request !== request) return null;
      inFlight = null;
      // A failed refresh keeps the last good answer.
      const kept = access ?? snapshotOf(owner.id)?.access ?? null;
      save({ owner: owner.id, loadedAt: Date.now(), access: kept });
      return kept;
    });
  inFlight = { owner: owner.id, request };
  return request;
}

/**
 * The answer for the signed-in person. Synchronous when it is here (or not needed), else a promise that also settles
 * with null after a failure or a long wait: the caller then decides by the client matrix.
 */
export function ensureMyAccess(): MyAccess | null | Promise<MyAccess | null> {
  const owner = currentOwner();
  if (!owner) return null;
  listen();
  const here = snapshotOf(owner.id);
  if (here) {
    refreshWhenOld();
    return here.access;
  }
  return Promise.race([load(owner), new Promise<null>((resolve) => window.setTimeout(resolve, WAIT_LIMIT_MS, null))]);
}

/** Asks the server again: after a sign-in and after a write that may change the person's own access. */
export async function refreshMyAccess(): Promise<MyAccess | null> {
  const owner = currentOwner();
  if (!owner) return null;
  listen();
  // An answer already on its way may be older than the write that called this.
  inFlight = null;
  return Promise.race([load(owner), new Promise<null>((resolve) => window.setTimeout(resolve, WAIT_LIMIT_MS, null))]);
}

export function readMyAccess(): MyAccess | null {
  const owner = currentOwner();
  return owner ? (snapshotOf(owner.id)?.access ?? null) : null;
}

/** True while a signed-in staff member's answer has neither arrived nor failed. */
export function isMyAccessPending(): boolean {
  const owner = currentOwner();
  return Boolean(owner) && !snapshotOf(owner!.id);
}

export function subscribeMyAccess(notify: () => void) {
  listen();
  subscribers.add(notify);
  // A page outside the guarded routes (sign-in, "/", the denial page) opened while signed in asks by itself.
  if (isMyAccessPending()) void ensureMyAccess();
  return () => {
    subscribers.delete(notify);
  };
}

function refreshWhenOld() {
  if (document.visibilityState === "hidden") return;
  const owner = currentOwner();
  const here = owner ? snapshotOf(owner.id) : null;
  if (owner && here && Date.now() - here.loadedAt > REFRESH_AFTER_MS) void load(owner);
}

function listen() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("focus", refreshWhenOld);
  document.addEventListener("visibilitychange", refreshWhenOld);
  // A null detail is a sign-out; the event of another tab carries none.
  window.addEventListener(AUTH_SESSION_STORAGE_CHANGED_EVENT, (event) => {
    if ((event as CustomEvent<unknown>).detail === null && !currentOwner()) forget();
  });
}
