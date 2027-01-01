import { useEffect, type ReactNode } from "react";
import { Navigate, useLocation, useNavigate } from "@tanstack/react-router";

import { getAuthScope, getCurrentAccount } from "@/platform/auth/api/auth-storage";
import type { StoredAuthSession } from "@/platform/auth/api/auth-token-storage";
import { getCurrentStudentSession } from "@/platform/auth/api/student-auth-storage";
import { ReauthDialog } from "@/platform/auth/components/reauth-dialog";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";
import { isStudentOnlySession, misroutedStudentHome } from "@/platform/auth/permissions/student-only";
import { projectVerifiedWorkspaces } from "@/platform/auth/permissions/workspace-capability-projection";
import { requiresTeacherOnboarding } from "@/platform/auth/types/account-lifecycle";
import { buildLoginRedirectTarget, buildRedirectPath } from "@/platform/auth/utils/auth-redirects";
import { canAccessPortal } from "@/platform/auth/utils/portal-access";
import { isBffAuthEnabled } from "@/lib/api-client";
import type { Workspace } from "@/platform/workspaces/workspace-domain";
import { AUTH_BYPASS_ENABLED } from "@/platform/auth/config/auth-bypass";

type PortalKey = NonNullable<StoredAuthSession["portal"]>;

type PortalAuthGateProps = {
  children: ReactNode;
  portal: PortalKey;
  requiredPermission?: string;
  /** The route's own workspace. AMS shares the lms portal, so the portal alone would ask for TEACHER. */
  requiredWorkspace?: Workspace;
};

// The bypass check lives in a thin wrapper so the enforcing gates can call hooks unconditionally.
export function PortalAuthGate(props: PortalAuthGateProps) {
  return AUTH_BYPASS_ENABLED ? <>{props.children}</> : <EnforcedPortalAuthGate {...props} />;
}

function EnforcedPortalAuthGate({ children, portal, requiredPermission, requiredWorkspace }: PortalAuthGateProps) {
  const auth = useAuthSession(portal);
  const location = useLocation();
  const redirect = buildRedirectPath(location.pathname, location.searchStr, location.hash);
  const studentSession = getCurrentStudentSession();
  // The login mutation writes the server-backed session before navigation, but
  // the portal-specific hook may not have observed the storage event yet. Read
  // the persisted identity as a synchronous fallback so a workspace redirect
  // cannot briefly evaluate an authenticated account as anonymous.
  const compatibilityPortals = portal === "elearning"
    ? ["lms", "lcms"] as const
    : portal === "lcms"
      ? ["lcms", "lms"] as const
      : portal === "lms"
        ? ["lms", "lcms"] as const
        : [portal] as const;
  const storedTeacherAccount = compatibilityPortals
    .map((candidate) => getCurrentAccount(candidate))
    .find((candidate): candidate is NonNullable<typeof candidate> => Boolean(candidate));
  const storedTeacherSession = compatibilityPortals
    .map((candidate) => getAuthScope(candidate).session)
    .find((candidate): candidate is NonNullable<typeof candidate> => Boolean(candidate));
  const teacherAccount = isBffAuthEnabled()
    ? auth.account ?? null
    : portal === "elearning"
      ? auth.account ?? storedTeacherAccount
      : auth.account ?? storedTeacherAccount;
  const normalizedTeacherAccount = teacherAccount ?? null;
  const teacherSession = isBffAuthEnabled()
    ? auth.session
    : auth.session ?? storedTeacherSession;
  const workspaces = projectVerifiedWorkspaces({ ...teacherSession });

  if (canAccessPortal({ portal, studentSession, teacherAccount: normalizedTeacherAccount, teacherSession, requiredPermission, requiredWorkspace })) {
    // Onboarding is a staff flow; a learner-only account is never sent there (STU-01).
    if (needsOnboarding(normalizedTeacherAccount) && !isStudentOnlySession(workspaces)) {
      return <NavigateOnce href={`/onboarding?${new URLSearchParams({ redirect }).toString()}`} />;
    }

    return (
      <>
        {children}
        <ReauthDialog
          open={auth.reauthRequired}
          onReauthenticate={auth.actions.reauthenticate}
          onSignOut={auth.actions.signOut}
        />
      </>
    );
  }

  if (normalizedTeacherAccount) {
    const studentHome = misroutedStudentHome({ workspaces, lifecycle: normalizedTeacherAccount.lifecycle }, location.pathname);
    if (studentHome) return <Navigate replace to={studentHome} />;
    return <Navigate replace to={accessDeniedPath(portal, normalizedTeacherAccount.email, redirect)} />;
  }

  const loginTarget = buildLoginRedirectTarget(location.pathname, location.searchStr, location.hash);
  return loginTarget ? <Navigate replace to={loginTarget} /> : null;
}

/**
 * Navigates once per target. <Navigate> re-fires on every render of the gate, and each call cancels the one before
 * it while the lazy first-login page is still loading: the tab froze on /teacher and the page never opened.
 */
export function NavigateOnce({ href }: { href: string }) {
  const navigate = useNavigate();
  useEffect(() => {
    void navigate({ href, replace: true });
  }, [navigate, href]);
  return null;
}

export function AuthenticatedAccountGate({ children }: { children: ReactNode }) {
  return AUTH_BYPASS_ENABLED ? <>{children}</> : <EnforcedAuthenticatedAccountGate>{children}</EnforcedAuthenticatedAccountGate>;
}

function EnforcedAuthenticatedAccountGate({ children }: { children: ReactNode }) {
  const auth = useAuthSession();
  const location = useLocation();

  if (auth.account) return <>{children}</>;

  const loginTarget = buildLoginRedirectTarget(location.pathname, location.searchStr, location.hash);
  return loginTarget ? <Navigate replace to={loginTarget} /> : null;
}

export function TeacherPortalAuthGate({ children }: Omit<PortalAuthGateProps, "portal">) {
  return <PortalAuthGate portal="lms">{children}</PortalAuthGate>;
}

export function StudentPortalAuthGate({ children }: Omit<PortalAuthGateProps, "portal">) {
  return <PortalAuthGate portal="elearning">{children}</PortalAuthGate>;
}

function needsOnboarding(account: ReturnType<typeof useAuthSession>["account"]) {
  return Boolean(account && requiresTeacherOnboarding(account.lifecycle));
}

function accessDeniedPath(portal: PortalKey, email: string, redirect: string) {
  return `/access-denied?${new URLSearchParams({ portal, email, redirect }).toString()}`;
}
