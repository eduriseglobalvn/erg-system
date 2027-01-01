import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { activePreview, setSeasonPreview } from "@/domain/seasonal/season-preview";
import { startAccountSeasonPreview } from "@/platform/auth/api/season-preview-access";
import {
  beginPreviewStudent,
  clearStoredAuthSessions,
  clearTeacherSessionSnapshot,
  persistStudentSession,
  STUDENT_LOCAL_SESSION_KEY,
  TEACHER_LOCAL_SESSION_KEY,
  writeStoredAuthIdentity,
  type StoredAuthIdentity,
} from "@/platform/auth/api/auth-token-storage";
import { setPersistedJsonValue } from "@/stores/persisted-store";

const staff = (permissions: string[], rememberMe = false): StoredAuthIdentity => ({
  accountId: "staff-1",
  rememberMe,
  accessToken: "token",
  refreshToken: "refresh",
  expiresAt: "2099-01-01T00:00:00Z",
  portal: "lms",
  portals: ["lms"],
  workspaces: ["TEACHER"],
  permissions,
});
const admin = () => writeStoredAuthIdentity(staff(["admin.workspace.access"]));
// A super admin holds only the wildcard.
const superAdmin = () => writeStoredAuthIdentity(staff(["*"]));
const teacher = () => writeStoredAuthIdentity(staff(["lms.read"]));
const student = () => persistStudentSession({ id: "hs-1", accessToken: "token", expiresAt: "2099-01-01T00:00:00Z", portal: "elearning", permissions: [] });
const viewAsStudent = () => {
  beginPreviewStudent("class-1", "6A");
  writeStoredAuthIdentity({ ...staff([]), accountId: "test-student", portals: ["elearning"], workspaces: ["STUDENT"] });
};

let stop: (() => void) | undefined;
const start = () => (stop = startAccountSeasonPreview());
const shown = () => activePreview?.event ?? null;

beforeEach(() => window.history.replaceState(null, "", "/?event=tet&time=night"));
afterEach(() => {
  stop?.();
  sessionStorage.clear();
  localStorage.clear();
  clearTeacherSessionSnapshot();
  window.history.replaceState(null, "", "/");
});

describe("who may preview, decided at load", () => {
  it.each([
    ["signed out", () => {}, "tet"],
    ["admin", admin, "tet"],
    ["teacher", teacher, null],
    ["student", student, null],
    ["super admin", superAdmin, "tet"],
    ["super admin viewing as a student", () => { superAdmin(); viewAsStudent(); }, "tet"],
    ["remembered super admin, token not exchanged yet", () => setPersistedJsonValue(TEACHER_LOCAL_SESSION_KEY, { ...staff(["*"], true), accessToken: undefined }), "tet"],
    ["admin with a student signed in to the same tab", () => { student(); admin(); }, "tet"],
    ["admin with a student remembered in this browser", () => { setPersistedJsonValue(STUDENT_LOCAL_SESSION_KEY, { id: "hs-1", refreshToken: "refresh", rememberMe: true }); admin(); }, "tet"],
    ["admin viewing as a student", () => { admin(); viewAsStudent(); }, "tet"],
    ["teacher viewing as a student", () => { teacher(); viewAsStudent(); }, null],
    ["remembered admin, token not exchanged yet", () => setPersistedJsonValue(TEACHER_LOCAL_SESSION_KEY, { ...staff(["admin.workspace.access"], true), accessToken: undefined }), "tet"],
    ["remembered teacher, token not exchanged yet", () => setPersistedJsonValue(TEACHER_LOCAL_SESSION_KEY, { ...staff([], true), accessToken: undefined }), null],
  ])("%s", (_role, signIn, event) => {
    signIn();
    start();
    expect(shown()).toBe(event);
  });
});

it.each([
  ["teacher", teacher],
  ["student", student],
])("ends as soon as a %s signs in, and returns after sign-out", (_role, signIn) => {
  start();
  const redraw = vi.fn();
  window.addEventListener("season", redraw);
  signIn();
  expect(shown()).toBeNull();
  expect(redraw).toHaveBeenCalled();
  sessionStorage.clear();
  clearTeacherSessionSnapshot();
  clearStoredAuthSessions();
  expect(shown()).toBe("tet");
  window.removeEventListener("season", redraw);
});

it("keeps the same preview, with its picked scheme, when an admin signs in", () => {
  start();
  activePreview!.scheme = "warm";
  admin();
  expect(activePreview).toMatchObject({ event: "tet", time: "evening", scheme: "warm" });
});

it.each([
  ["signed out", () => {}, "tet-am"],
  ["admin", admin, "tet-am"],
  ["teacher", teacher, null],
  ["student", student, null],
])("keeps the same rule for the lunar preview: %s", (_role, signIn, event) => {
  setSeasonPreview(null, (url) => url); // a new page load
  window.history.replaceState(null, "", "/?event=tet-am");
  signIn();
  start();
  expect(shown()).toBe(event);
});
