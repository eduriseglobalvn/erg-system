import { beforeEach, describe, expect, it, vi } from "vitest";

const scopes: Record<string, { workspaces: string[] } | null> = {};

vi.mock("@/platform/auth/api/student-auth-storage", () => ({ getCurrentStudentSession: () => null, logoutStudentSession: vi.fn() }));
vi.mock("@/platform/auth/api/auth-storage", () => ({
  getAuthScope: (portal = "default") => ({ portal, session: scopes[portal] ?? null }),
  getCurrentAccount: () => ({ createdAt: "", email: "hs", fullName: "Học Sinh", id: "u1", title: "" }),
  logoutAccount: vi.fn(),
}));

import { getCurrentElearningViewerSession } from "@/platform/auth/api/elearning-viewer-session";

describe("getCurrentElearningViewerSession", () => {
  beforeEach(() => {
    for (const key of Object.keys(scopes)) delete scopes[key];
  });

  it("marks a learner who signed in on the staff login page, so the account page offers the password change", () => {
    scopes.lms = { workspaces: ["STUDENT"] };
    expect(getCurrentElearningViewerSession()).toMatchObject({ learnerPortal: "lms", viewerKind: "teacher" });
  });

  it("does not mark staff previewing the student portal", () => {
    scopes.lms = { workspaces: ["TEACHER", "STUDENT"] };
    expect(getCurrentElearningViewerSession()?.learnerPortal).toBeUndefined();
  });
});
