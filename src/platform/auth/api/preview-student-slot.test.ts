import { beforeEach, expect, test } from "vitest";

import {
  beginPreviewStudent,
  clearStoredAuthSessions,
  currentTabAccountId,
  readPreviewStudentState,
  readStoredAuthIdentity,
  writeStoredAuthIdentity,
} from "@/platform/auth/api/auth-token-storage";

const future = new Date(Date.now() + 3_600_000).toISOString();

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

test("the test student lives in its own tab slot and signing out keeps the staff session", () => {
  writeStoredAuthIdentity({ accountId: "teacher-1", accessToken: "t", refreshToken: "tr", expiresAt: future, portal: "lms", rememberMe: true } as never);

  beginPreviewStudent("c1", "6A");
  writeStoredAuthIdentity({ accountId: "preview-1", accessToken: "p", refreshToken: "pr", expiresAt: future, portal: "lms", rememberMe: true } as never);
  expect(currentTabAccountId()).toBe("preview-1");
  expect(readStoredAuthIdentity("lms")?.accountId).toBe("preview-1");
  expect(readPreviewStudentState()?.session?.rememberMe).toBe(false);
  expect(window.localStorage.getItem("erg-learning.preview-student")).toBeNull();

  clearStoredAuthSessions();
  expect(readPreviewStudentState()).toBeNull();
  expect(readStoredAuthIdentity("lms")?.accountId).toBe("teacher-1");
});
