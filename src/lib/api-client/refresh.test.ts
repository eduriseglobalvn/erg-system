import { afterEach, expect, test, vi } from "vitest";

import { clearTeacherSessionSnapshot, TEACHER_LOCAL_SESSION_KEY } from "@/platform/auth/api/auth-token-storage";
import { refreshStoredAuthSession, withRefreshLock } from "./refresh";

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
