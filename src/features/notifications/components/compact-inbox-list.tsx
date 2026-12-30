import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ExpandLessRoundedIcon from "@mui/icons-material/ExpandLessRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import Box from "@mui/material/Box";
import Collapse from "@mui/material/Collapse";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgEmptyState, ErgErrorState, ErgStatusChip } from "@/components/erg-mui";
import { formatDateTimeVi, formatListTimeVi } from "@/domain/formatters/format-date";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { fetchNotificationFeed, markNotificationRead, notificationQueryKeys, resolveNotificationQueryScope } from "../api/notification-api";
import type { NotificationPortal } from "../api/notification-types";
import { filterInbox, needsAck, priorityLabel, type InboxItem } from "./inbox-filters";
import { groupBySender } from "./inbox-groups";
import { notificationWorkspaceOfPortal, resolveNotificationTarget } from "./notification-target";

const INBOX_SIZE = 50;

type RowProps = { item: InboxItem; unread: boolean; count?: number; open?: boolean; nested?: boolean; onClick: () => void };

/** One line on wide screens: who or what, the start of the text, the time. Phones put the text on a second line. */
function Row({ count = 1, item, nested = false, onClick, open, unread }: RowProps) {
  const priority = priorityLabel(item);
  const ack = needsAck(item);
  const text = item.bodyPreview === item.title ? "" : item.bodyPreview;
  const label = [unread && "Chưa đọc", priority, ack && "Cần xác nhận", item.title, count > 1 && `${count} tin`, text, formatDateTimeVi(item.createdAt)].filter(Boolean).join(", ");
  const Chevron = open ? ExpandLessRoundedIcon : ExpandMoreRoundedIcon;
  return (
    <ListItemButton aria-expanded={open} aria-label={label} onClick={onClick} sx={{ gap: 1.5, minHeight: 48, pl: nested ? 5 : 2, pr: 2, py: 1 }}>
      <Box aria-hidden sx={{ bgcolor: unread ? "primary.main" : "transparent", borderRadius: "50%", flexShrink: 0, height: 8, width: 8 }} />
      <Box sx={{ alignItems: { md: "center" }, columnGap: 2, display: "flex", flex: 1, flexDirection: { md: "row", xs: "column" }, minWidth: 0 }}>
        {nested ? null : (
          <Box sx={{ alignItems: "center", display: "flex", flexShrink: 0, gap: 1, maxWidth: { md: 360, xs: "100%" }, minWidth: { md: 240 } }}>
            <Typography noWrap variant={unread ? "subtitle2" : "body2"}>{item.title}</Typography>
            {count > 1 ? <ErgStatusChip label={`${count} tin`} tone="neutral" /> : null}
            {priority ? <ErgStatusChip label={priority} tone={priority === "Khẩn" ? "error" : "warning"} /> : null}
            {ack ? <ErgStatusChip label="Cần xác nhận" tone="info" /> : null}
          </Box>
        )}
        <Typography noWrap sx={{ color: "text.secondary", flex: { md: 1 }, minWidth: 0 }} variant="body2">{text}</Typography>
      </Box>
      <Typography sx={{ color: "text.secondary", flexShrink: 0 }} variant="caption">{formatListTimeVi(item.createdAt)}</Typography>
      {open === undefined ? null : <Chevron aria-hidden fontSize="small" sx={{ color: "text.secondary" }} />}
    </ListItemButton>
  );
}

type CompactInboxListProps = {
  portal: NotificationPortal;
  unreadOnly: boolean;
  /** Opens the message itself. */
  onOpen: (item: InboxItem) => void;
  /** Goes straight to what the message is about (a support conversation or ticket). */
  onOpenTarget: (href: string) => void;
};

/** The admin's received messages, one short line each; several support messages of one person fold into one line. */
export function CompactInboxList({ onOpen, onOpenTarget, portal, unreadOnly }: CompactInboxListProps) {
  const queryClient = useQueryClient();
  const scope = resolveNotificationQueryScope(portal);
  const status = unreadOnly ? "unread" : "all";
  const [openKey, setOpenKey] = useState<string | null>(null);
  const query = useQuery({
    queryKey: notificationQueryKeys.inbox(portal, status, 0, INBOX_SIZE, scope),
    queryFn: ({ signal }) => fetchNotificationFeed({ portal, status, page: 0, size: INBOX_SIZE }, signal),
    staleTime: QUERY_POLICIES.realtime.staleTime,
    gcTime: QUERY_POLICIES.realtime.gcTime,
  });
  const { mutate: markRead } = useMutation({
    mutationFn: (id: string) => markNotificationRead(id, portal),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.root(portal, scope) }),
    meta: { silent: true },
  });

  // Support messages hold only the start of the text: the conversation is where they are read and answered.
  const open = (item: InboxItem) => {
    const support = item.eventType === "CHAT_MESSAGE" || item.eventType === "SUPPORT_TICKET";
    const target = support ? resolveNotificationTarget(item, notificationWorkspaceOfPortal(portal)) : null;
    if (!target) return onOpen(item);
    if (item.unread) markRead(item.id);
    onOpenTarget(target);
  };

  if (query.isPending) return <ContentPendingSkeleton />;
  if (query.isError) {
    return (
      <ErgErrorState
        title="Không tải được thông báo"
        description="Kiểm tra kết nối rồi thử lại."
        action={<ErgButton variant="outlined" onClick={() => void query.refetch()}>Thử lại</ErgButton>}
      />
    );
  }
  const groups = groupBySender(filterInbox(query.data.items, "ALL"));
  if (!groups.length) return <ErgEmptyState title={unreadOnly ? "Không còn tin chưa đọc." : "Chưa có tin nào."} />;
  return (
    <List aria-label="Danh sách thông báo" disablePadding sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, overflow: "hidden" }}>
      {groups.map(({ items, key, unread }) => {
        const single = items.length === 1;
        return (
          <ListItem key={key} disablePadding divider sx={{ alignItems: "stretch", flexDirection: "column" }}>
            <Row
              count={items.length}
              item={items[0]}
              onClick={() => (single ? open(items[0]) : setOpenKey(openKey === key ? null : key))}
              open={single ? undefined : openKey === key}
              unread={unread > 0}
            />
            {single ? null : (
              <Collapse in={openKey === key} unmountOnExit>
                <List aria-label={`Tin của ${items[0].title}`} disablePadding>
                  {items.map((item) => (
                    <ListItem key={item.id} disablePadding><Row item={item} nested onClick={() => open(item)} unread={item.unread} /></ListItem>
                  ))}
                </List>
              </Collapse>
            )}
          </ListItem>
        );
      })}
    </List>
  );
}
