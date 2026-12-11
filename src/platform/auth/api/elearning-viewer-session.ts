import { getAuthScope, getCurrentAccount, logoutAccount } from "@/platform/auth/api/auth-storage";
import { getCurrentStudentSession, logoutStudentSession, type StudentSession } from "@/platform/auth/api/student-auth-storage";
import { isStudentOnlySession } from "@/platform/auth/permissions/student-only";

export type ElearningViewerSession = StudentSession & {
  schoolName?: string;
  title?: string;
  viewerKind: "student" | "teacher";
  /**
   * A learner who signed in on the staff login page and was sent here: viewerKind stays "teacher" (the session lives
   * in that portal's storage), but the account is a student's and may change its own password. Holds that portal.
   */
  learnerPortal?: "lms" | "lcms";
};

export function getCurrentElearningViewerSession(): ElearningViewerSession | null {
  const studentSession = getCurrentStudentSession();
  if (studentSession) {
    return {
      ...studentSession,
      viewerKind: "student",
    };
  }

  const teacherAccount = getCurrentAccount();
  if (!teacherAccount) return null;

  const lms = getAuthScope("lms").session;
  const lcms = lms ? null : getAuthScope("lcms").session;
  const teacherSession = lms ?? lcms ?? getAuthScope().session;
  const staffLogin = lms ?? lcms;

  return {
    accessToken: teacherSession?.accessToken,
    className: teacherAccount.title || "Giáo viên",
    email: teacherAccount.email,
    id: teacherAccount.id,
    loggedInAt: teacherAccount.lastLoginAt ?? teacherAccount.createdAt,
    name: teacherAccount.fullName,
    portal: "elearning",
    refreshToken: teacherSession?.refreshToken,
    rememberMe: true,
    schoolName: teacherAccount.department,
    title: teacherAccount.title,
    viewerKind: "teacher",
    ...(staffLogin && isStudentOnlySession(staffLogin.workspaces ?? []) ? { learnerPortal: lms ? ("lms" as const) : ("lcms" as const) } : {}),
  };
}

/** Portal holding this viewer's token for /users/me calls: a student's own session, the staff portal a learner signed in through, or the default. */
export function viewerAccountPortal(viewer: ElearningViewerSession | null) {
  return viewer?.viewerKind === "student" ? ("elearning" as const) : viewer?.learnerPortal;
}

export function logoutElearningViewerSession() {
  logoutStudentSession();
  logoutAccount();
}
