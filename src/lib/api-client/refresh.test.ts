import { afterEach, expect, test, vi } from "vitest";

import { clearTeacherSessionSnapshot, getStoredAccessToken, TEACHER_LOCAL_SESSION_KEY } from "@/platform/auth/api/auth-token-storage";
import { getRequestAccessToken, refreshStoredAuthSession, restoreRememberedStaffSession, withRefreshLock } from "./refresh";

afterEach(() => {
  clearTeacherSessionSnapshot();
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function storeSession(accessToken: string) {
  window.localStorage.setItem(
    TEACHER_LOCAL_SESSION_KEY,
    JSON.stringify({ accountId: "author-1", accessToken, refreshToken: "refresh-1", loggedInAt: new Date().toISOString(), portal: "lcms", portals: ["lcms"], rememberMe: true }),
  );
}

function refreshResponse() {
  return new Response(JSON.stringify({ data: { accessToken: "fresh", refreshToken: "refresh-2", expiresIn: 900 } }), { status: 200, headers: { "Content-Type": "application/json" } });
}

test("without Web Locks, callers still take turns through the storage lease (Safari < 15.4)", async () => {
  vi.stubGlobal("navigator", { ...navigator, locks: undefined });
  let running = 0;
  let overlapped = false;
  const job = async () => {
    running += 1;
    if (running > 1) overlapped = true;
    await new Promise((resolve) => setTimeout(resolve, 40));
    running -= 1;
    return "done";
  };
  await expect(Promise.all([withRefreshLock(job), withRefreshLock(job), withRefreshLock(job)])).resolves.toEqual(["done", "done", "done"]);
  expect(overlapped).toBe(false);
  expect(window.localStorage.getItem("erg-auth-refresh-lease")).toBeNull();
});

test("concurrent 401s in one tab rotate the refresh token once", async () => {
  vi.stubEnv("VITE_API_BASE", "https://api.erg.test");
  storeSession("stale");
  const fetchMock = vi.fn(async () => refreshResponse());
  vi.stubGlobal("fetch", fetchMock);

  const tokens = await Promise.all([refreshStoredAuthSession("lcms", "stale"), refreshStoredAuthSession("lcms", "stale")]);

  expect(tokens).toEqual(["fresh", "fresh"]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("a late 401 for a token this tab already replaced reuses the newer token instead of rotating again", async () => {
  vi.stubEnv("VITE_API_BASE", "https://api.erg.test");
  storeSession("newer");
  const fetchMock = vi.fn(async () => refreshResponse());
  vi.stubGlobal("fetch", fetchMock);

  await expect(refreshStoredAuthSession("lcms", "older")).resolves.toBe("newer");
  expect(fetchMock).not.toHaveBeenCalled();
});

/** This tab holds `accessToken` from its own rotation ("refresh-1"); the remembered copy shared by all tabs holds `sharedRefreshToken`. */
function storeTabSession(accessToken: string, sharedRefreshToken: string) {
  const session = { accountId: "author-1", loggedInAt: new Date().toISOString(), portal: "lcms", portals: ["lcms"], rememberMe: true };
  window.sessionStorage.setItem("erg-learning.session.temp.lcms", JSON.stringify({ ...session, accessToken, refreshToken: "refresh-1" }));
  window.localStorage.setItem(TEACHER_LOCAL_SESSION_KEY, JSON.stringify({ ...session, refreshToken: sharedRefreshToken }));
}

function refreshedWith(fetchMock: ReturnType<typeof vi.fn>) {
  return fetchMock.mock.calls.map(([, init]) => JSON.parse(String((init as RequestInit).body)).refreshToken);
}

test("#410: a tab whose token another tab's rotation ended rotates before the request instead of sending the dead token", async () => {
  vi.stubEnv("VITE_API_BASE", "https://api.erg.test");
  storeTabSession("mine", "refresh-from-other-tab");
  const fetchMock = vi.fn(async () => refreshResponse());
  vi.stubGlobal("fetch", fetchMock);

  await expect(getRequestAccessToken("lcms", "/api/v1/rbac/catalog")).resolves.toBe("fresh");
  expect(refreshedWith(fetchMock)).toEqual(["refresh-from-other-tab"]);
  // Now this tab's token is the session's current one again: the next request does not rotate.
  await expect(getRequestAccessToken("lcms", "/api/v1/admin/users")).resolves.toBe("fresh");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("#410: a late 401 does not retry with a newer token of this tab that another tab's rotation has ended", async () => {
  vi.stubEnv("VITE_API_BASE", "https://api.erg.test");
  storeTabSession("newer-but-dead", "refresh-from-other-tab");
  const fetchMock = vi.fn(async () => refreshResponse());
  vi.stubGlobal("fetch", fetchMock);

  await expect(refreshStoredAuthSession("lcms", "older")).resolves.toBe("fresh");
  expect(refreshedWith(fetchMock)).toEqual(["refresh-from-other-tab"]);
});

test("a tab alone with its sign-in keeps its token: nothing rotates before the request", async () => {
  vi.stubEnv("VITE_API_BASE", "https://api.erg.test");
  storeTabSession("mine", "refresh-1");
  const fetchMock = vi.fn(async () => refreshResponse());
  vi.stubGlobal("fetch", fetchMock);

  await expect(getRequestAccessToken("lcms", "/api/v1/rbac/catalog")).resolves.toBe("mine");
  expect(fetchMock).not.toHaveBeenCalled();
});

test.each([
  ["/", 1],
  ["/login", 1],
  ["/teacher", 0], // its route guard refreshes
])("opening %s with a remembered staff sign-in: %i refresh before the first render", async (pathname, calls) => {
  vi.stubEnv("VITE_API_BASE", "https://api.erg.test");
  window.localStorage.setItem(
    TEACHER_LOCAL_SESSION_KEY,
    JSON.stringify({ accountId: "teacher-1", refreshToken: "refresh-1", loggedInAt: new Date().toISOString(), portal: "lms", portals: ["lms"], rememberMe: true }),
  );
  const fetchMock = vi.fn(async () => refreshResponse());
  vi.stubGlobal("fetch", fetchMock);

  await restoreRememberedStaffSession(pathname);

  expect(fetchMock).toHaveBeenCalledTimes(calls);
  expect(getStoredAccessToken("lms")).toBe(calls ? "fresh" : undefined);
});

test("a failed network at startup keeps the remembered sign-in for the next start", async () => {
  vi.stubEnv("VITE_API_BASE", "https://api.erg.test");
  storeSession("");
  vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));

  await restoreRememberedStaffSession("/");

  expect(window.localStorage.getItem(TEACHER_LOCAL_SESSION_KEY)).toContain("refresh-1");
});
