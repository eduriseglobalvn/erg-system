import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { isScheduleNotification } from "@/features/lms/components/lms-teacher-shell-utils";
import { fetchUnreadNotificationCount, notificationQueryKeys } from "@/features/notifications/api/notification-api";
import { PUSH_MESSAGE_TYPE } from "@/features/notifications/push/push-floating-model";
import { teachingCalendarQueryKeys } from "@/features/teaching-calendar/api/teaching-calendar-api";
import { QUERY_POLICIES } from "@/lib/query-policy";

/** Unread count for the bell, the sidebar and the dock, refreshed when a push arrives. */
export function useLmsTeacherNotifications({ accountId, apiBacked, tenantId }: { accountId: string | undefined; apiBacked: boolean; tenantId: string }) {
  const queryClient = useQueryClient();
  const notificationScope = useMemo(() => ({ accountId, tenantId }), [accountId, tenantId]);
  const notificationUnreadQuery = useQuery({
    queryKey: notificationQueryKeys.unreadCount("lms", notificationScope),
    queryFn: ({ signal }) => fetchUnreadNotificationCount("lms", signal),
    enabled: apiBacked,
    staleTime: QUERY_POLICIES.realtime.staleTime,
    gcTime: QUERY_POLICIES.realtime.gcTime,
    refetchOnMount: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    const handleNotificationMessage = (event: MessageEvent) => {
      if (event.data?.type !== PUSH_MESSAGE_TYPE) return;

      const portal = typeof event.data.payload?.portal === "string" ? event.data.payload.portal.toLowerCase() : "lms";
      if (portal !== "lms") return;

      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.root("lms", notificationScope) });
      if (isScheduleNotification(event.data.payload)) {
        void queryClient.invalidateQueries({ queryKey: teachingCalendarQueryKeys.portalRoot("lms", tenantId) });
      }
    };

    navigator.serviceWorker.addEventListener("message", handleNotificationMessage);
    return () => navigator.serviceWorker.removeEventListener("message", handleNotificationMessage);
  }, [notificationScope, queryClient, tenantId]);

  return notificationUnreadQuery.data?.unread ?? 0;
}
