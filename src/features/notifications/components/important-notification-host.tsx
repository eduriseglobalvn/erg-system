import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgDialog, ErgStatusChip } from "@/components/erg-mui";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { QUERY_POLICIES } from "@/lib/query-policy";

import {
  ackNotification,
  fetchNotificationDetail,
  fetchNotificationFeed,
  markNotificationRead,
  notificationQueryKeys,
  resolveNotificationQueryScope,
} from "../api/notification-api";
import type { NotificationFeedItem, NotificationPortal } from "../api/notification-types";
import { useUnreadNotificationQuery } from "../hooks/use-unread-notification-count";
import { useQuizActive } from "../push/use-html-flags";
import { inboxSourceLabel, needsAck, priorityLabel } from "./inbox-filters";
import { NoticeStrip } from "./notice-strip";

/** Same page as the student Hộp thư (StudentInboxView), so both read one cache entry. */
const FEED_SIZE = 50;
/** The list follows the unread count; this only covers a count that stayed equal (one read elsewhere, one new). */
const FEED_FALLBACK_MS = 5 * 60_000;
const SNOOZE_KEY = "erg.important-notification.snoozed";

/**
 * Every unread message, and messages still waiting for "Đã đọc" (ack), oldest first. The sender can keep a message out
 * (showBanner false: inbox only, unless it needs an ack) and an expired one never comes up.
 */
export function importantNotificationQueue(items: NotificationFeedItem[], hidden: ReadonlySet<string>, now: number) {
  return items
    .filter((item) => !hidden.has(item.id) && !(item.expiresAt && Date.parse(item.expiresAt) <= now)
      && (needsAck(item) || (item.unread && item.showBanner !== false)))
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

function readSnoozed(): string[] {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(SNOOZE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/**
 * What the student has not read yet, one at a time: a banner at the top of the page (red for "Khẩn", amber for "Quan trọng", blue otherwise),
 * or a popup that cannot be skipped when the sender asked for "Đã đọc". `urgentOnly` leaves out the banners below "Khẩn". Waits while a quiz is open. Mount inside NoticeStack.
 */
export function ImportantNotificationHost({ portal, urgentOnly = false }: { portal: NotificationPortal; urgentOnly?: boolean }) {
  const queryClient = useQueryClient();
  const scope = resolveNotificationQueryScope(portal);
  const quizActive = useQuizActive();
  const [snoozed, setSnoozed] = useState(readSnoozed);
  // Acted on here: hidden at once, before the refetch confirms it.
  const [done, setDone] = useState<string[]>([]);
  // The banner shows the short text; "Xem đầy đủ" loads the whole message into it.
  const [expanded, setExpanded] = useState("");
  const feed = useQuery({
    queryKey: notificationQueryKeys.inbox(portal, "all", 0, FEED_SIZE, scope),
    queryFn: ({ signal }) => fetchNotificationFeed({ portal, status: "all", page: 0, size: FEED_SIZE }, signal),
    staleTime: QUERY_POLICIES.realtime.staleTime,
    gcTime: QUERY_POLICIES.realtime.gcTime,
    refetchInterval: FEED_FALLBACK_MS,
    refetchOnWindowFocus: true,
  });
  // One small request a minute; the list is loaded again only when the number moved.
  const unread = useUnreadNotificationQuery(portal);
  const seenUnread = useRef(unread.data?.unread);
  const { refetch } = feed;
  useEffect(() => {
    const next = unread.data?.unread;
    const before = seenUnread.current;
    seenUnread.current = next;
    if (before !== undefined && next !== undefined && before !== next) void refetch();
  }, [refetch, unread.data?.unread]);
  const queue = importantNotificationQueue(feed.data?.items ?? [], new Set([...snoozed, ...done]), Math.max(feed.dataUpdatedAt, unread.dataUpdatedAt))
    .filter((entry) => !urgentOnly || needsAck(entry) || entry.priorityLevel === "URGENT");
  const item = queue[0];
  const detail = useQuery({
    queryKey: notificationQueryKeys.detail(portal, item?.id ?? "", scope),
    queryFn: ({ signal }) => fetchNotificationDetail(item!.id, portal, signal),
    enabled: Boolean(item) && !quizActive && (needsAck(item!) || expanded === item!.id),
    staleTime: QUERY_POLICIES.realtime.staleTime,
    gcTime: QUERY_POLICIES.realtime.gcTime,
  });
  const confirm = useMutation({
    mutationFn: async (current: NotificationFeedItem) => {
      if (needsAck(current)) await ackNotification(current.id, portal);
      if (current.unread) await markNotificationRead(current.id, portal);
    },
    onSuccess: (_, current) => setDone((ids) => [...ids, current.id]),
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationQueryKeys.root(portal, scope) }),
  });

  if (!item || quizActive) return null;

  const mustAck = needsAck(item);
  const priority = priorityLabel(item);
  const body = (detail.data?.id === item.id ? detail.data.body : "") || item.description;
  const later = () => {
    const next = [...snoozed, item.id];
    try {
      sessionStorage.setItem(SNOOZE_KEY, JSON.stringify(next));
    } catch {
      // Storage blocked: still hidden until the page reloads.
    }
    setSnoozed(next);
  };

  const counter = queue.length > 1 ? `1/${queue.length}` : "";
  if (!mustAck) {
    const full = expanded === item.id;
    return (
      <NoticeStrip
        severity={item.priorityLevel === "URGENT" ? "error" : item.priorityLevel === "IMPORTANT" ? "warning" : "info"}
        title={item.title}
        meta={[priority, inboxSourceLabel(item), formatDateTimeVi(item.createdAt), counter].filter(Boolean).join(" · ")}
        actions={
          <>
            <Button variant="outlined" color="inherit" size="small" disabled={confirm.isPending} onClick={() => confirm.mutate(item)}>Đã đọc</Button>
            {full ? null : <Button variant="text" color="inherit" size="small" onClick={() => setExpanded(item.id)}>Xem đầy đủ</Button>}
            <Button variant="text" color="inherit" size="small" onClick={later}>Để sau</Button>
          </>
        }
      >
        <Typography variant="body2" sx={{ mt: 0.5, overflowWrap: "anywhere", whiteSpace: "pre-line", ...(full ? { maxHeight: "40dvh", overflowY: "auto" } : { display: "-webkit-box", overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: { xs: 1, md: 3 } }) }}>
          {full ? body : item.description}
        </Typography>
      </NoticeStrip>
    );
  }

  return (
    <ErgDialog
      open
      title={item.title}
      // Without onClose MUI ignores Escape and backdrop clicks: a required ack can only be answered with "Đã đọc".
      actions={<ErgButton variant="contained" loading={confirm.isPending} onClick={() => confirm.mutate(item)}>Đã đọc</ErgButton>}
    >
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, mb: 1.5 }}>
        {priority ? <ErgStatusChip label={priority} tone={item.priorityLevel === "URGENT" ? "error" : "warning"} /> : null}
        {counter ? <Typography variant="caption" sx={{ color: "text.secondary", ml: "auto" }}>{counter}</Typography> : null}
      </Box>
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        {[inboxSourceLabel(item), formatDateTimeVi(item.createdAt)].filter(Boolean).join(" · ")}
      </Typography>
      <Typography variant="body1" sx={{ mt: 2, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{body}</Typography>
    </ErgDialog>
  );
}
