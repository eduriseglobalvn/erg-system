import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { clearStoredAuthSessions, clearTeacherSessionSnapshot, portalSessionKey, TEACHER_TEMP_SESSION_KEY, updateStoredAuthSessionTokens } from "@/platform/auth/api/auth-token-storage";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";
import { I18nProvider } from "@/platform/i18n";

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: new QueryClient() }, createElement(I18nProvider, null, children));

function reset() {
  clearTeacherSessionSnapshot();
  window.localStorage.clear();
  window.sessionStorage.clear();
}

beforeEach(reset);
afterEach(reset);

test("a component mounted with an ended access token shows its account once the token is refreshed", () => {
  window.localStorage.setItem("erg-learning.accounts", JSON.stringify([{ id: "acc-1", fullName: "Giáo viên Một", email: "a@erg.test" }]));
  window.sessionStorage.setItem(portalSessionKey(TEACHER_TEMP_SESSION_KEY, "lms"), JSON.stringify({
    accountId: "acc-1", accessToken: "old", refreshToken: "r1", expiresAt: "2000-01-01T00:00:00.000Z", permissions: ["lms.class.read"], portal: "lms", portals: ["lms"], rememberMe: false,
  }));
  const { result } = renderHook(() => useAuthSession("lms"), { wrapper });
  expect(result.current.account).toBeNull();

  act(() => { updateStoredAuthSessionTokens("lms", { accessToken: "new", refreshToken: "r2", expiresAt: "2099-01-01T00:00:00.000Z" }); });
  expect(result.current.account?.fullName).toBe("Giáo viên Một");
  expect(result.current.session?.permissions).toEqual(["lms.class.read"]);
  expect(result.current.profileForm.fullName).toBe("Giáo viên Một");

  act(() => result.current.actions.signOut());
  act(() => clearStoredAuthSessions());
  expect(result.current.account).toBeNull();
});
