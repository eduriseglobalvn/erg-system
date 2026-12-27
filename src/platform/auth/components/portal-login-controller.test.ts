import { describe, expect, it, vi } from "vitest";

import type { StoredAuthSession } from "@/platform/auth/api/auth-token-storage";
import {
  defaultPortalRedirect,
  redirectAfterAuth,
  resolveDefaultPostLoginRedirect,
} from "@/platform/auth/components/portal-login-controller";

const adminAccount = {
  id: "admin",
  email: "admin@erg.edu.vn",
  role: "admin",
} as never;

const teacherAccount = {
  id: "teacher",
  email: "teacher@erg.edu.vn",
  role: "teacher",
} as never;

function session(overrides: Partial<StoredAuthSession> = {}): StoredAuthSession {
  return {
    accountEmail: "teacher@erg.edu.vn",
    permissions: ["lms.dashboard.read"],
    portals: ["lms"],
    workspaces: ["TEACHER"],
    ...overrides,
  };
}

describe("post-login workspace redirect", () => {
  it("lands an Admin account in Admin when the login URL has no explicit redirect", () => {
    expect(resolveDefaultPostLoginRedirect(
      adminAccount,
      "lms",
      session({
        accountEmail: "admin@erg.edu.vn",
        permissions: ["lms.admin"],
        roles: ["admin"],
        workspaces: ["ADMIN", "TEACHER"],
      }),
    )).toBe("/admin");
  });

  it("lands a super admin (wildcard permission, all workspaces) in Admin", () => {
    expect(resolveDefaultPostLoginRedirect(
      { id: "sa", email: "admin@erg.edu.vn", role: "teacher" } as never,
      "lms",
      session({ permissions: ["*"], roles: ["system.super_admin"], workspaces: ["ADMIN", "CRM", "STUDENT", "TEACHER"] }),
    )).toBe("/admin");
  });

  it("lands the content portal on the Admin home, not the unfinished resources page", () => {
    expect(defaultPortalRedirect("lcms")).toBe("/admin");
    expect(resolveDefaultPostLoginRedirect(adminAccount, "lcms", session({ workspaces: ["ADMIN"] }))).toBe("/admin");
  });

  it("lands an AMS user, admins included, in AMS on the ams host and nowhere else", () => {
    const amsAdmin = session({ permissions: ["*"], roles: ["system.super_admin"], workspaces: ["ADMIN", "AMS", "TEACHER"] });
    vi.stubGlobal("location", new URL("https://ams.erg.edu.vn/login"));
    try {
      expect(resolveDefaultPostLoginRedirect(adminAccount, "lms", amsAdmin)).toBe("/ams");
      expect(resolveDefaultPostLoginRedirect(teacherAccount, "lms", session())).toBe("/teacher");
    } finally {
      vi.unstubAllGlobals();
    }
    expect(resolveDefaultPostLoginRedirect(adminAccount, "lms", amsAdmin)).toBe("/admin");
  });

  it("keeps a teacher-only account in Teacher and a student-only account in Student", () => {
    expect(resolveDefaultPostLoginRedirect(teacherAccount, "lms", session())).toBe("/teacher");
    expect(resolveDefaultPostLoginRedirect(
      { id: "student", email: "student@erg.edu.vn", role: "teacher" } as never,
      "lms",
      session({
        accountEmail: "student@erg.edu.vn",
        permissions: ["elearning.assignment.read_self"],
        portals: ["elearning"],
        workspaces: ["STUDENT"],
      }),
    )).toBe("/student");
  });

  it("preserves an explicit deep link instead of replacing it with the default landing", () => {
    const navigateTo = vi.fn();
    redirectAfterAuth(
      adminAccount,
      "lms",
      "/teacher/calendar",
      navigateTo,
      {
        hasExplicitRedirect: true,
        session: session({
          accountEmail: "admin@erg.edu.vn",
          permissions: ["lms.admin", "lms.dashboard.read", "lms.schedule.read"],
          roles: ["admin"],
          workspaces: ["ADMIN", "TEACHER"],
        }),
      },
    );

    expect(navigateTo).toHaveBeenCalledWith("/teacher/calendar");
  });

  it("sends a student with a stale /teacher redirect to the student portal, not access denied", () => {
    const navigateTo = vi.fn();
    redirectAfterAuth(
      { id: "student", email: "student@erg.edu.vn", role: "teacher" } as never,
      "lms",
      "/teacher/home",
      navigateTo,
      {
        hasExplicitRedirect: true,
        session: session({
          accountEmail: "student@erg.edu.vn",
          permissions: ["elearning.assignment.read_self", "lms.assignment.read_self"],
          portals: ["elearning", "lms"],
          workspaces: ["TEACHER", "STUDENT"],
        }),
      },
    );

    expect(navigateTo).toHaveBeenCalledWith("/student");
  });

  it("keeps the tab of a student link through sign-in", () => {
    const navigateTo = vi.fn();
    redirectAfterAuth(
      { id: "student", email: "student@example.test", role: "teacher" } as never,
      "elearning",
      "/student?tab=assignments",
      navigateTo,
      {
        hasExplicitRedirect: true,
        session: session({ accountEmail: "student@example.test", permissions: ["elearning.assignment.read_self"], portals: ["elearning"], workspaces: ["STUDENT"] }),
      },
    );

    expect(navigateTo).toHaveBeenCalledWith("/student?tab=assignments");
  });
});
