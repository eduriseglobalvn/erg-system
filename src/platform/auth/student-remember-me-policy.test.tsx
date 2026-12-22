import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { purgeLegacyAuthStorage, STUDENT_LOCAL_SESSION_KEY, TEACHER_LOCAL_SESSION_KEY, TEACHER_TEMP_SESSION_KEY } from "@/platform/auth/api/auth-token-storage";
import { applySharedDeviceParam, isSharedDevice } from "@/platform/auth/api/shared-device";
import { loginStudentWithApi } from "@/platform/auth/api/student-auth-storage";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";
import { isIdleSignOutExempt } from "@/platform/auth/hooks/use-idle-sign-out";
import { I18nProvider } from "@/platform/i18n";

const rememberedStudent = { className: "", email: "hs@erg.edu.vn", loggedInAt: new Date().toISOString(), name: "HS", rememberMe: true, refreshToken: "refresh", portal: "elearning" };

afterEach(() => {
  applySharedDeviceParam("?shared-device=off"); // the persisted store caches the flag past localStorage.clear()
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}><I18nProvider>{children}</I18nProvider></QueryClientProvider>;
}

test("remember me starts unticked on every login form", () => {
  expect(renderHook(() => useAuthSession("elearning"), { wrapper }).result.current.rememberMe).toBe(false);
  expect(renderHook(() => useAuthSession("lms"), { wrapper }).result.current.rememberMe).toBe(false);
});

test("a student the staff form remembered without asking is forgotten once; staff and later opt-ins stay", () => {
  const student = { accountId: "s1", loggedInAt: new Date().toISOString(), portal: "lms", portals: ["elearning"], refreshToken: "r", rememberMe: true };
  const open = `${TEACHER_TEMP_SESSION_KEY}.lms`;
  window.localStorage.setItem(TEACHER_LOCAL_SESSION_KEY, JSON.stringify(student));
  window.sessionStorage.setItem(open, JSON.stringify(student));
  purgeLegacyAuthStorage();
  expect(window.localStorage.getItem(TEACHER_LOCAL_SESSION_KEY)).toBeNull();
  expect(JSON.parse(window.sessionStorage.getItem(open) ?? "null")).toMatchObject({ refreshToken: "r", rememberMe: false });

  window.localStorage.setItem(TEACHER_LOCAL_SESSION_KEY, JSON.stringify(student));
  purgeLegacyAuthStorage();
  expect(window.localStorage.getItem(TEACHER_LOCAL_SESSION_KEY)).not.toBeNull();

  window.localStorage.clear();
  window.localStorage.setItem(TEACHER_LOCAL_SESSION_KEY, JSON.stringify({ ...student, portals: ["lms", "elearning"] }));
  purgeLegacyAuthStorage();
  expect(window.localStorage.getItem(TEACHER_LOCAL_SESSION_KEY)).not.toBeNull();
});

test("the staff form remembers only a ticked box, and never on a shared computer", async () => {
  vi.stubEnv("VITE_API_BASE", "https://api.erg.test");
  const fetchMock = vi.fn(async (_url?: string | URL | Request, _init?: RequestInit) =>
    new Response(JSON.stringify({ data: { user: { id: "s1", email: "hs@erg.edu.vn", fullName: "HS" }, accessToken: "a", refreshToken: "r", expiresIn: 900 } }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }));
  vi.stubGlobal("fetch", fetchMock);
  const { result } = renderHook(() => useAuthSession("lms"), { wrapper });

  await act(async () => { await result.current.actions.login("lms"); });
  expect(window.localStorage.getItem(TEACHER_LOCAL_SESSION_KEY)).toBeNull();

  act(() => result.current.setRememberMe(true));
  await act(async () => { await result.current.actions.login("lms"); });
  expect(window.localStorage.getItem(TEACHER_LOCAL_SESSION_KEY)).not.toBeNull();

  applySharedDeviceParam("?shared-device=on");
  expect(window.localStorage.getItem(TEACHER_LOCAL_SESSION_KEY)).toBeNull();
  await act(async () => { await result.current.actions.login("lms"); });
  expect(window.localStorage.getItem(TEACHER_LOCAL_SESSION_KEY)).toBeNull();
});

test("?shared-device=on marks the computer as shared and forgets a remembered student; =off clears it", () => {
  window.localStorage.setItem(STUDENT_LOCAL_SESSION_KEY, JSON.stringify(rememberedStudent));

  applySharedDeviceParam("?redirect=%2Fstudent&shared-device=on");
  expect(isSharedDevice()).toBe(true);
  expect(window.localStorage.getItem(STUDENT_LOCAL_SESSION_KEY)).toBeNull();

  applySharedDeviceParam("?redirect=%2Fstudent");
  expect(isSharedDevice()).toBe(true);

  applySharedDeviceParam("?shared-device=off");
  expect(isSharedDevice()).toBe(false);
});

test("a student on a shared computer is never remembered, even if remember me was sent", async () => {
  applySharedDeviceParam("?shared-device=on");
  vi.stubEnv("VITE_API_BASE", "https://api.erg.test");
  const fetchMock = vi.fn(async (_url?: string | URL | Request, _init?: RequestInit) =>
    new Response(JSON.stringify({ data: { user: { id: "s1", email: "hs@erg.edu.vn" }, accessToken: "a", refreshToken: "r", expiresIn: 900 } }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }));
  vi.stubGlobal("fetch", fetchMock);

  await loginStudentWithApi({ email: "hs@erg.edu.vn", password: "pw", rememberMe: true });

  expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({ rememberMe: false });
  expect(window.localStorage.getItem(STUDENT_LOCAL_SESSION_KEY)).toBeNull();
});

test("only a remembered student on a personal device is exempt from the idle sign-out", () => {
  expect(isIdleSignOutExempt()).toBe(false);

  window.localStorage.setItem(STUDENT_LOCAL_SESSION_KEY, JSON.stringify(rememberedStudent));
  expect(isIdleSignOutExempt()).toBe(true);

  window.localStorage.setItem("erg-shared-device", "true");
  expect(isIdleSignOutExempt()).toBe(false);
});
