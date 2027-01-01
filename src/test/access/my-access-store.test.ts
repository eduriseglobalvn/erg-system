import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { centreAccess, twoScreenTeacherAccess, viewOnlySchoolAccess } from "@/test/fixtures/my-access-fixtures";

const api = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  apiRequest: api.request,
  hasApiBase: () => true,
}));

import { clearStoredAuthSessions, writeStoredAuthIdentity } from "@/platform/auth/api/auth-token-storage";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { ensureMyAccess, isMyAccessPending, readMyAccess, refreshMyAccess } from "@/platform/auth/access/my-access-store";
import { resolveDefaultPostLoginRedirect, postLoginPath } from "@/platform/auth/components/portal-login-controller";
import type { Workspace } from "@/platform/workspaces/workspace-domain";

function signIn(accountId: string, workspaces: Workspace[], permissions: string[] = []) {
  const session = {
    accountId, rememberMe: false, accessToken: "token", portal: "lms" as const, tenantId: "erg", permissions, workspaces,
    expiresAt: new Date(Date.now() + 900_000).toISOString(),
  };
  writeStoredAuthIdentity(session);
  return session;
}
const account = { id: "a", email: "a@erg.test", role: "teacher" } as never;

beforeEach(() => {
  api.request.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  clearStoredAuthSessions();
});

describe("my access store", () => {
  it("asks once, then answers synchronously, also after a reload of the page", async () => {
    signIn("a", ["ADMIN"]);
    api.request.mockResolvedValue(viewOnlySchoolAccess);
    expect(isMyAccessPending()).toBe(true);
    await Promise.all([ensureMyAccess(), ensureMyAccess()]);
    expect(api.request).toHaveBeenCalledTimes(1);
    expect(ensureMyAccess()).toEqual(viewOnlySchoolAccess);
    expect(window.sessionStorage.getItem("erg-learning.my-access")).toContain("admin.schools");
    expect(window.sessionStorage.getItem("erg-learning.my-access")).not.toContain("token");
  });

  it("asks nothing for a learner or a signed-out tab", () => {
    expect(ensureMyAccess()).toBeNull();
    signIn("s", ["STUDENT"]);
    expect(ensureMyAccess()).toBeNull();
    expect(isMyAccessPending()).toBe(false);
    expect(api.request).not.toHaveBeenCalled();
  });

  it("settles with no answer after a failure, and keeps the last good one when only a refresh fails", async () => {
    signIn("b", ["ADMIN"]);
    api.request.mockRejectedValueOnce(new Error("offline"));
    expect(await ensureMyAccess()).toBeNull();
    expect(isMyAccessPending()).toBe(false);
    api.request.mockResolvedValueOnce(centreAccess);
    expect(await refreshMyAccess()).toEqual(centreAccess);
    api.request.mockRejectedValueOnce(new Error("offline"));
    expect(await refreshMyAccess()).toEqual(centreAccess);
  });

  it("never gives one account the answer of another", async () => {
    signIn("a", ["ADMIN"]);
    api.request.mockResolvedValue(centreAccess);
    await ensureMyAccess();
    clearStoredAuthSessions();
    expect(readMyAccess()).toBeNull();
    expect(window.sessionStorage.getItem("erg-learning.my-access")).toBeNull();
    signIn("other", ["TEACHER"]);
    expect(readMyAccess()).toBeNull();
    expect(isMyAccessPending()).toBe(true);
  });

  it("asks again when the tab comes back after a while, not before", async () => {
    signIn("a", ["ADMIN"]);
    api.request.mockResolvedValue(viewOnlySchoolAccess);
    await refreshMyAccess();
    window.dispatchEvent(new Event("focus"));
    expect(api.request).toHaveBeenCalledTimes(1);
    vi.useFakeTimers({ now: Date.now() + 6 * 60_000, toFake: ["Date"] });
    window.dispatchEvent(new Event("focus"));
    expect(api.request).toHaveBeenCalledTimes(2);
  });

  it("updates the components that show buttons", async () => {
    signIn("a", ["ADMIN"]);
    api.request.mockResolvedValue(viewOnlySchoolAccess);
    const { result } = renderHook(() => useMyAccess());
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.canButton("admin.schools", "update")).toBe(false);
    api.request.mockResolvedValue(centreAccess);
    await act(async () => { await refreshMyAccess(); });
    expect(result.current.canButton("admin.schools", "update")).toBe(true);
  });
});

describe("landing after sign-in", () => {
  it("opens the admin home for an account the client matrix would refuse", async () => {
    const session = signIn("a", ["ADMIN"], viewOnlySchoolAccess.permissions);
    expect(resolveDefaultPostLoginRedirect(account, "lms", session)).toBe("/teacher/home");
    api.request.mockResolvedValue(viewOnlySchoolAccess);
    await refreshMyAccess();
    expect(postLoginPath(account, "lms", "/teacher/home", { hasExplicitRedirect: true, session })).toBe("/admin");
    expect(postLoginPath(account, "lms", "/admin/schools/scores", { hasExplicitRedirect: true, session })).toBe("/admin/schools/scores");
  });

  it("opens the first allowed screen when the portal's home is not open, from either sign-in page", async () => {
    const session = signIn("a", ["TEACHER"], twoScreenTeacherAccess.permissions);
    api.request.mockResolvedValue(twoScreenTeacherAccess);
    await refreshMyAccess();
    expect(postLoginPath(account, "lms", "/teacher/home", { hasExplicitRedirect: false, session })).toBe("/teacher/attendance");
    expect(postLoginPath(account, "lcms", "/admin", { hasExplicitRedirect: false, session })).toBe("/teacher/attendance");
  });

  it("opens the asset portal for an account that has only that one", () => {
    const session = signIn("a", ["AMS"], ["ams.read"]);
    expect(postLoginPath(account, "lms", "/teacher/home", { hasExplicitRedirect: false, session })).toBe("/ams");
  });
});
