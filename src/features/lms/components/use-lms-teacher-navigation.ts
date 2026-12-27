import { useMemo } from "react";

import {
  LMS_MENU_GROUPS,
  lmsMobileMoreItems,
  STUDENT_PREVIEW_PATH,
  visibleLmsDockItems,
} from "@/features/lms/components/lms-teacher-shell-config";
import { canNavigateToLmsPath, filterLmsNavigation } from "@/features/lms/navigation/lms-navigation";
import { studentPreviewHref } from "@/features/elearning/student-dashboard/utils/student-preview-class";
import { useIsStudentPreview } from "@/platform/auth/hooks/use-student-preview";

type Permissions = { grantedPermissions?: readonly string[]; deniedPermissions?: readonly string[] };

/** What the signed-in teacher can open: sidebar (also searched by Ctrl K), phone dock and "Tất cả" tiles. */
export function useLmsTeacherNavigation({ bootstrapPermissions, previewClassId, session, unreadNotificationCount }: {
  bootstrapPermissions: Permissions | undefined;
  previewClassId: string | undefined;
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
  // The entry needs the permission (filter below) and a session that only previews: a real student would land on their own portal.
  const canPreview = useIsStudentPreview();
  const previewPath = previewClassId ? studentPreviewHref(previewClassId) : STUDENT_PREVIEW_PATH;
  const filteredMenuGroups = useMemo(
    () => filterLmsNavigation(LMS_MENU_GROUPS, grantedPermissions, deniedPermissions).map((group) => ({
      ...group,
      items: group.items.flatMap((item) => {
        if (item.id === "student-preview") return canPreview ? [{ ...item, path: previewPath }] : [];
        // Same unread count as the bell and the mobile dock.
        if (item.id === "notifications-inbox" && unreadNotificationCount > 0) return [{ ...item, badge: unreadNotificationCount > 99 ? "99+" : String(unreadNotificationCount) }];
        return [item];
      }),
    })),
    [canPreview, deniedPermissions, grantedPermissions, previewPath, unreadNotificationCount],
  );
  const mobileDockItems = useMemo(
    () =>
      visibleLmsDockItems((path) => canNavigateToLmsPath(path, grantedPermissions, deniedPermissions))
        .map((item) => (item.id === "inbox" ? { ...item, badgeCount: unreadNotificationCount } : item)),
    [deniedPermissions, grantedPermissions, unreadNotificationCount],
  );
  const mobileMoreItems = useMemo(
    () => lmsMobileMoreItems.flatMap((item) => {
      if (!canNavigateToLmsPath(item.path, grantedPermissions, deniedPermissions)) return [];
      if (item.path === STUDENT_PREVIEW_PATH) return canPreview ? [{ ...item, path: previewPath }] : [];
      return [item];
    }),
    [canPreview, deniedPermissions, grantedPermissions, previewPath],
  );

  return { grantedPermissions, deniedPermissions, filteredMenuGroups, mobileDockItems, mobileMoreItems };
}
