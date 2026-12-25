import { StudentGameBanner } from "@/features/elearning/student-tier/components/student-game-banner";
import type { NotificationPortal } from "@/features/notifications/api/notification-types";
import { ImportantNotificationHost } from "@/features/notifications/components/important-notification-host";
import { NoticeStack } from "@/features/notifications/components/notice-strip";

/** Unread messages and the rank game's events, floating over every student page as banners. */
export function StudentBanners({ accountId, portal, onViewRank }: { accountId?: string | null; portal: NotificationPortal; onViewRank: () => void }) {
  return (
    <NoticeStack>
      <ImportantNotificationHost portal={portal} />
      {accountId ? <StudentGameBanner accountId={accountId} onViewRank={onViewRank} /> : null}
    </NoticeStack>
  );
}
