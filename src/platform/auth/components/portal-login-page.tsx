import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";

import { startNoelHandover } from "@/components/seasonal/noel-handover-store";
import { getAuthScope, getCurrentAccount } from "@/platform/auth/api/auth-storage";
import { applySharedDeviceParam, isSharedDevice } from "@/platform/auth/api/shared-device";
import { getCurrentStudentSession } from "@/platform/auth/api/student-auth-storage";
import { AuthFormPanel } from "@/platform/auth/components/auth-form-panel";
import {
  defaultPortalRedirect,
  handleLoginSubmit,
  handleStudentLoginSubmit,
  postLoginPath,
  resolveDefaultPostLoginRedirect,
  sanitizeRedirect,
} from "@/platform/auth/components/portal-login-controller";
import { getPortalLoginCopy, type PortalKey } from "@/platform/auth/components/portal-login-copy";
import { NoticeBanner, PortalLoginShell } from "@/platform/auth/components/portal-login-presentation";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";
import { isStudentOnlySession, misroutedStudentHome } from "@/platform/auth/permissions/student-only";
import { canonicalWorkspaceForPath } from "@/platform/workspaces/workspace-route";
import { projectVerifiedWorkspaces } from "@/platform/auth/permissions/workspace-capability-projection";
import { isAuthOnlyRedirect, sanitizeLocalRedirect } from "@/platform/auth/utils/auth-redirects";
import { canAccessPortal } from "@/platform/auth/utils/portal-access";
import { isBffAuthEnabled } from "@/lib/api-client";

type AuthSession = ReturnType<typeof useAuthSession>;

type PortalLoginPageProps = {
  portal: PortalKey;
  badge?: string;
  title?: string;
  description?: string;
  /** Called with the destination as soon as a sign-in succeeds, before the navigation starts. */
  onSignedIn?: (path: string) => void;
};

export function PortalLoginPage({ badge, description, onSignedIn, portal, title }: PortalLoginPageProps) {
  const auth = useAuthSession(portal);
  const location = useLocation();
  const navigate = useNavigate();
  const access = useMyAccess(auth.session);
  const [studentNotice, setStudentNotice] = useState<AuthSession["notice"] | null>(null);
  // ?shared-device=on|off on the login page marks this computer as shared (see shared-device.ts).
  const [sharedDevice] = useState(() => {
    applySharedDeviceParam(location.searchStr);
    return isSharedDevice();
  });
  // Read once: this page stays mounted while the destination chunk loads, and by then the address is already the
  // destination's, so a second read found no redirect and sent the student to Tổng quan instead of the tab they opened.
  const [requestedRedirect] = useState(() => new URLSearchParams(location.searchStr).get("redirect"));
  const hasExplicitRedirect = Boolean(requestedRedirect && sanitizeLocalRedirect(requestedRedirect));
  const redirect = sanitizeRedirect(
    requestedRedirect,
    resolveDefaultPostLoginRedirect(auth.account, portal, auth.session ?? getAuthScope(portal).session) || defaultPortalRedirect(portal),
  );
  const copy = getPortalLoginCopy(portal);
  const resolvedCopy = {
    ...copy,
    badge: badge ?? copy.badge,
    title: title ?? copy.title,
    description: description ?? copy.description,
  };
  const studentSession = getCurrentStudentSession();
  const teacherAccount = isBffAuthEnabled()
    ? auth.account
    : portal === "elearning"
      ? getCurrentAccount("lms") ?? getCurrentAccount("lcms")
      : auth.account;
  const teacherSession = isBffAuthEnabled()
    ? auth.session
    : portal === "elearning"
      ? getAuthScope("lms").session ?? getAuthScope("lcms").session ?? getAuthScope(portal).session
      : getAuthScope(portal).session;
  const navigateTo = (path: string) => {
    // Let the auth/account storage event render once before TanStack Router
    // evaluates the destination's workspace guard. This matters for a direct
    // post-login deep link such as /student; otherwise the guard can see the
    // pre-login route context for one navigation tick.
    // Only reached after a successful sign-in.
    onSignedIn?.(path);
    startNoelHandover();
    window.setTimeout(() => void navigate({ href: path, replace: true }), 0);
  };

  const sessionWorkspaces = projectVerifiedWorkspaces({ ...(auth.session ?? teacherSession) });
  const redirectPath = redirect.split(/[?#]/, 1)[0];
  const destination = access.loaded && auth.account ? postLoginPath(auth.account, portal, redirect, { hasExplicitRedirect, session: teacherSession }) : redirect;
  const redirectTarget = access.pending
    ? null
    : canAccessPortal({ portal, studentSession, teacherAccount, teacherSession })
      ? destination
      : portal !== "elearning" && auth.account
        ? isAuthOnlyRedirect(portal, redirect)
          ? redirect
          // A learner-only account on a staff page goes to the student home, never to the denial page.
          : misroutedStudentHome({ workspaces: sessionWorkspaces, lifecycle: auth.account.lifecycle }, redirectPath)
            // Already on its way to a student page (a signed-in learner opening /login): let the student guard decide.
            ?? (isStudentOnlySession(sessionWorkspaces) && canonicalWorkspaceForPath(redirectPath) === "STUDENT"
              ? redirect
              : postLoginPath(auth.account, portal, redirect, { hasExplicitRedirect, session: teacherSession }))
        : null;

  // A string dependency navigates once per target. <Navigate> re-fires on every render while the
  // lazy destination is pending, which loops into "Maximum update depth exceeded".
  useEffect(() => {
    if (redirectTarget) void navigate({ href: redirectTarget, replace: true });
  }, [navigate, redirectTarget]);

  if (redirectTarget) return null;

  return (
    <PortalLoginShell>
      <NoticeBanner notice={portal === "elearning" ? studentNotice : auth.notice} />
      <AuthFormPanel
        rememberMe={auth.rememberMe}
        rememberMeDisabled={sharedDevice}
        showPassword={auth.showPassword}
        loginForm={auth.loginForm}
        onRememberMeChange={auth.setRememberMe}
        onShowPasswordToggle={() => auth.setShowPassword((current) => !current)}
        onLoginFormChange={auth.setLoginForm}
        onLoginSubmit={(event) =>
          portal === "elearning"
            ? handleStudentLoginSubmit(event, auth, redirect, navigateTo, setStudentNotice)
            : handleLoginSubmit(event, auth, portal, redirect, navigateTo, { hasExplicitRedirect })
        }
        onForgotPassword={() => {
          if (portal === "elearning") {
            setStudentNotice({
              tone: "info",
              message:
                "Tài khoản học sinh chỉ được cấp bởi nhà trường hoặc ERG. Nếu quên mật khẩu, vui lòng liên hệ giáo viên phụ trách.",
            });
            return;
          }
          auth.actions.forgotPassword();
        }}
        loginTitle={resolvedCopy.formTitle}
      />
    </PortalLoginShell>
  );
}
