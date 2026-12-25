import { useMutation, useQueryClient } from "@tanstack/react-query";
import DoneAllRoundedIcon from "@mui/icons-material/DoneAllRounded";

import { ErgIconButton } from "@/components/erg-mui";

import { markAllNotificationsRead, notificationQueryKeys, resolveNotificationQueryScope } from "../api/notification-api";
import type { NotificationPortal } from "../api/notification-types";
import { useUnreadNotificationCount } from "../hooks/use-unread-notification-count";

/** Inbox header action (canvas N12/N15 `done_all`): marks the whole inbox read; hidden when nothing is unread. */
export function MarkAllReadButton({ portal }: { portal: NotificationPortal }) {
  const queryClient = useQueryClient();
  const unread = useUnreadNotificationCount(portal);
  const markAll = useMutation({
    mutationFn: () => markAllNotificationsRead(portal),
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationQueryKeys.root(portal, resolveNotificationQueryScope(portal)) }),
  });
  if (!unread) return null;
  return (
    <ErgIconButton
      label="Đánh dấu tất cả đã đọc"
      // Not `disabled` while pending: a disabled button swallows the tooltip's events.
      onClick={() => { if (!markAll.isPending) markAll.mutate(); }}
      sx={{ border: 1, borderColor: "divider", borderRadius: "50%", bgcolor: "background.paper", width: 44, height: 44 }}
    >
      <DoneAllRoundedIcon />
    </ErgIconButton>
  );
}
