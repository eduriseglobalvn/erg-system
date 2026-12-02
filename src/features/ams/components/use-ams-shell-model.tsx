import { useMemo } from "react";
import { useLocation } from "@tanstack/react-router";

import type { PortalInfo, PortalMobileDock } from "@/components/portal/ErgPortalLayout";
import { AmsMenuSheet } from "@/features/ams/components/ams-menu-sheet";
import { amsMenuGroupsFor, amsMobileDockItems, resolveAmsDockId, type AmsDockId } from "@/features/ams/components/ams-shell-config";
import { useAmsAccess, type AmsRole } from "@/features/ams/hooks/use-ams-access";
import { nameInitials } from "@/domain/formatters/format-initials";
import { logoutAccount } from "@/platform/auth/api/auth-storage";
import { logoutStudentSession } from "@/platform/auth/api/student-auth-storage";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";

const ROLE_LABEL: Record<AmsRole, string> = { admin: "Quản trị AMS", manager: "Quản lý", it_staff: "Nhân viên IT" };

/** Menu groups, portal info and phone dock for the desktop shell and the phone frame (same pruning in both). */
export function useAmsShellModel() {
  const { pathname } = useLocation();
  const access = useAmsAccess();
  const { account, session } = useAuthSession("lms");
  const userName = account?.fullName || account?.email?.split("@")[0] || "Nhân viên IT";
  const userEmail = account?.email ?? "";
  const initials = nameInitials(userName) || "IT";

  const menuGroups = useMemo(() => amsMenuGroupsFor(access), [access]);
  const portalInfo: PortalInfo = useMemo(
    () => ({
      name: "ERG AMS",
      plan: "Quản lý thiết bị",
      centerName: "ERG Education",
      userName,
      userEmail,
      workspaceCapabilities: session?.workspaces,
      workspacePortals: session?.portals ?? ["lms"],
    }),
    [session?.portals, session?.workspaces, userEmail, userName],
  );

  const mobileDock: PortalMobileDock<AmsDockId> = useMemo(
    () => ({
      ariaLabel: "Điều hướng thiết bị",
      activeId: resolveAmsDockId(pathname),
      items: amsMobileDockItems(initials),
      renderSheet: (sheet) => (
        <AmsMenuSheet
          account={{ email: userEmail, initials, name: userName }}
          menuGroups={menuGroups}
          onClose={sheet.onClose}
          onNavigate={sheet.onNavigate}
          onSignOut={() => {
            logoutStudentSession();
            logoutAccount();
            window.location.reload();
          }}
          open={sheet.open}
          roleLabel={ROLE_LABEL[access.role]}
        />
      ),
    }),
    [access.role, initials, menuGroups, pathname, userEmail, userName],
  );

  return { access, menuGroups, mobileDock, portalInfo };
}
