import { useMemo } from "react";

import {
  LMS_MENU_GROUPS,
  lmsMobileMoreItems,
  visibleLmsDockItems,
} from "@/features/lms/components/lms-teacher-shell-config";
import { canNavigateToLmsPath, filterLmsNavigation } from "@/features/lms/navigation/lms-navigation";

type Permissions = { grantedPermissions?: readonly string[]; deniedPermissions?: readonly string[] };

/** What the signed-in teacher can open: sidebar (also searched by Ctrl K), phone dock and "Tất cả" tiles. */
export function useLmsTeacherNavigation({ bootstrapPermissions, session, unreadNotificationCount }: {
  bootstrapPermissions: Permissions | undefined;
  session: { permissions?: readonly string[]; deniedPermissions?: readonly string[] } | null | undefined;
  unreadNotificationCount: number;
}) {
  const grantedPermissions = useMemo(
    () => bootstrapPermissions?.grantedPermissions ?? session?.permissions ?? [],
    [bootstrapPermissions?.grantedPermissions, session?.permissions],
  );
  const deniedPermissions = useMemo(
    () => bootstrapPermissions?.deniedPermissions ?? session?.deniedPermissions ?? [],
    [bootstrapPermissions?.deniedPermissions, session?.deniedPermissions],
  );
  const filteredMenuGroups = useMemo(
    () => filterLmsNavigation(LMS_MENU_GROUPS, grantedPermissions, deniedPermissions).map((group) => ({
      ...group,
      // Same unread count as the bell and the mobile dock.
      items: group.items.map((item) => (item.id === "notifications-inbox" && unreadNotificationCount > 0 ? { ...item, badge: unreadNotificationCount > 99 ? "99+" : String(unreadNotificationCount) } : item)),
    })),
    [deniedPermissions, grantedPermissions, unreadNotificationCount],
  );
  const mobileDockItems = useMemo(
    () =>
      visibleLmsDockItems((path) => canNavigateToLmsPath(path, grantedPermissions, deniedPermissions))
        .map((item) => (item.id === "inbox" ? { ...item, badgeCount: unreadNotificationCount } : item)),
    [deniedPermissions, grantedPermissions, unreadNotificationCount],
  );
  const mobileMoreItems = useMemo(
    () => lmsMobileMoreItems.filter((item) => canNavigateToLmsPath(item.path, grantedPermissions, deniedPermissions)),
    [deniedPermissions, grantedPermissions],
  );

  return { grantedPermissions, deniedPermissions, filteredMenuGroups, mobileDockItems, mobileMoreItems };
}
