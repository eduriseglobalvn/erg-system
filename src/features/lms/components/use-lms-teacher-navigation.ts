import { useCallback, useMemo } from "react";

import {
  LMS_MENU_GROUPS,
  lmsMobileMoreItems,
  REPORTED_MESSAGES_PATH,
  STUDENT_PREVIEW_PATH,
  visibleLmsDockItems,
} from "@/features/lms/components/lms-teacher-shell-config";
import { withUnreadBadges } from "@/features/lms/components/lms-teacher-shell-utils";
import { canNavigateToLmsPath, filterLmsNavigation } from "@/features/lms/navigation/lms-navigation";
import { studentPreviewHref } from "@/features/elearning/student-dashboard/utils/student-preview-class";
import { useIsStudentPreview } from "@/platform/auth/hooks/use-student-preview";
import { useMyAccessAnswer } from "@/platform/auth/access/my-access";
import { teacherPath } from "@/platform/workspaces/workspace-paths";

type Permissions = { grantedPermissions?: readonly string[]; deniedPermissions?: readonly string[] };

/** The preview entry opens `previewPath`, and is dropped without one. Other entries pass through. */
function withPreview<Item extends { path?: string }>(item: Item, previewPath: string | undefined): Item[] {
  if (item.path !== STUDENT_PREVIEW_PATH) return [item];
  return previewPath ? [{ ...item, path: previewPath }] : [];
}

/** The tile badge, capped like the sidebar one. */
const capBadge = (count: number) => (count > 99 ? "99+" : count);

/** What the signed-in teacher can open: sidebar (also searched by Ctrl K), phone dock and "Tất cả" tiles. */
export function useLmsTeacherNavigation({ bootstrapPermissions, previewClassId, session, unreadMessageCount, unreadNotificationCount, reportCount }: {
  bootstrapPermissions: Permissions | undefined;
  previewClassId: string | undefined;
  session: { permissions?: readonly string[]; deniedPermissions?: readonly string[] } | null | undefined;
  unreadMessageCount: number;
  unreadNotificationCount: number;
  /** Open reports; undefined until the server says this teacher may read them, and the entry stays hidden. */
  reportCount?: number;
}) {
  const grantedPermissions = useMemo(
    () => bootstrapPermissions?.grantedPermissions ?? session?.permissions ?? [],
    [bootstrapPermissions?.grantedPermissions, session?.permissions],
  );
  const deniedPermissions = useMemo(
    () => bootstrapPermissions?.deniedPermissions ?? session?.deniedPermissions ?? [],
    [bootstrapPermissions?.deniedPermissions, session?.deniedPermissions],
  );
  const access = useMyAccessAnswer();
  // The entry needs the permission (filter below) and a session that only previews: a real student would land on their own portal.
  const canPreview = useIsStudentPreview();
  const previewPath = canPreview ? studentPreviewHref(previewClassId ?? "") : undefined;
  // «Tin bị báo cáo» waits for the server's yes; a primitive, so the memos below stay cheap.
  const reportsHidden = reportCount === undefined;
  const allowed = useCallback((item: { path?: string }) => !reportsHidden || item.path !== REPORTED_MESSAGES_PATH, [reportsHidden]);
  const filteredMenuGroups = useMemo(
    () => filterLmsNavigation(LMS_MENU_GROUPS, grantedPermissions, deniedPermissions, access).map((group) => ({
      ...group,
      // Same unread counts as the bell and the mobile dock.
      items: withUnreadBadges(group.items, { "notifications-inbox": unreadNotificationCount, messages: unreadMessageCount, "reported-messages": reportCount ?? 0 })
        .filter(allowed)
        .flatMap((item) => withPreview(item, previewPath)),
    })),
    [access, allowed, deniedPermissions, grantedPermissions, previewPath, reportCount, unreadMessageCount, unreadNotificationCount],
  );
  const mobileDockItems = useMemo(
    () =>
      visibleLmsDockItems((path) => canNavigateToLmsPath(path, grantedPermissions, deniedPermissions, access))
        // Messages open from the "Tất cả" sheet.
        .map((item) => (item.id === "inbox" ? { ...item, badgeCount: unreadNotificationCount } : item.id === "all" ? { ...item, badgeCount: unreadMessageCount + (reportCount ?? 0), badgeNoun: reportCount ? "mục chưa xử lý" : "tin nhắn chưa đọc" } : item)),
    [access, deniedPermissions, grantedPermissions, reportCount, unreadMessageCount, unreadNotificationCount],
  );
  const mobileMoreItems = useMemo(
    () => lmsMobileMoreItems
      .filter((item) => canNavigateToLmsPath(item.path, grantedPermissions, deniedPermissions, access))
      .filter(allowed)
      .map((item) => (item.path === teacherPath("/messages") && unreadMessageCount > 0 ? { ...item, badge: capBadge(unreadMessageCount) } : item))
      .map((item) => (item.path === REPORTED_MESSAGES_PATH && reportCount ? { ...item, badge: capBadge(reportCount) } : item))
      .flatMap((item) => withPreview(item, previewPath)),
    [access, allowed, deniedPermissions, grantedPermissions, previewPath, reportCount, unreadMessageCount],
  );

  return { access, grantedPermissions, deniedPermissions, filteredMenuGroups, mobileDockItems, mobileMoreItems };
}
