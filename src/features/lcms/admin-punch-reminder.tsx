import { useLocation, useNavigate } from "@tanstack/react-router";

import { canNavigateToLmsPath } from "@/features/lms/navigation/lms-navigation";
import { PunchReminderDialog } from "@/features/timekeeping/components/punch/punch-reminder-dialog";
import { useMyAccessAnswer } from "@/platform/auth/access/my-access";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";
import { teacherPath } from "@/platform/workspaces/workspace-paths";

/** The punch popup for the admin portal; admins punch on the teacher portal's screen. */
export default function AdminPunchReminder() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const adminAuth = useAuthSession("lcms");
  const teacherAuth = useAuthSession("lms");
  const session = adminAuth.session ?? teacherAuth.session;
  const access = useMyAccessAnswer();
  return (
    <PunchReminderDialog
      enabled={canNavigateToLmsPath(teacherPath("/timekeeping"), session?.permissions, session?.deniedPermissions, access)}
      pathname={pathname}
      onOpen={(hash) => void navigate({ href: `${teacherPath("/timekeeping")}${hash}` })}
    />
  );
}
