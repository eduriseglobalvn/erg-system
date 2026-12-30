import { QUERY_POLICIES } from "@/lib/query-policy";

import { fetchNotificationFeed, notificationQueryKeys, resolveNotificationQueryScope } from "./notification-api";
import type { NotificationPortal } from "./notification-types";

/** Same page as the student Hộp thư (StudentInboxView), so both read one cache entry. */
const FEED_SIZE = 50;

/** The feed the important-message banner reads. */
export function importantFeedQueryOptions(portal: NotificationPortal) {
  return {
    queryKey: notificationQueryKeys.inbox(portal, "all", 0, FEED_SIZE, resolveNotificationQueryScope(portal)),
    queryFn: ({ signal }: { signal: AbortSignal }) => fetchNotificationFeed({ portal, status: "all", page: 0, size: FEED_SIZE }, signal),
    staleTime: QUERY_POLICIES.realtime.staleTime,
    gcTime: QUERY_POLICIES.realtime.gcTime,
  };
}
