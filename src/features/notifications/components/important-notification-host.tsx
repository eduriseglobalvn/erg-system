import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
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
import { UNREAD_POLL_MS } from "../hooks/use-unread-notification-count";
import { QUIZ_ACTIVE_ATTRIBUTE } from "../push/push-floating-model";
import { inboxSourceLabel, needsAck, priorityLabel } from "./inbox-filters";

/** Same page as the student Hộp thư (StudentInboxView), so both read one cache entry. */
const FEED_SIZE = 50;
const SNOOZE_KEY = "erg.important-notification.snoozed";

/** Unread IMPORTANT/URGENT messages, and messages still waiting for "Đã đọc" (ack), oldest first. */
export function importantNotificationQueue(items: NotificationFeedItem[], hidden: ReadonlySet<string>) {
  return items
    .filter((item) => !hidden.has(item.id) && (needsAck(item) || (item.unread && item.priorityLevel !== "INFO")))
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

function useQuizActive() {
  const root = document.documentElement;
  const [active, setActive] = useState(() => root.hasAttribute(QUIZ_ACTIVE_ATTRIBUTE));
  useEffect(() => {
    const observer = new MutationObserver(() => setActive(root.hasAttribute(QUIZ_ACTIVE_ATTRIBUTE)));
    observer.observe(root, { attributeFilter: [QUIZ_ACTIVE_ATTRIBUTE], attributes: true });
    return () => observer.disconnect();
  }, [root]);
  return active;
}

/** Popup in the middle of the student's screen for "Quan trọng"/"Khẩn" messages and ones that ask for "Đã đọc"; waits while a quiz is open. */
export function ImportantNotificationHost({ portal }: { portal: NotificationPortal }) {
  const queryClient = useQueryClient();
  const scope = resolveNotificationQueryScope(portal);
  const quizActive = useQuizActive();
  const [snoozed, setSnoozed] = useState(readSnoozed);
  // Acted on here: hidden at once, before the refetch confirms it.
  const [done, setDone] = useState<string[]>([]);
  const feed = useQuery({
    queryKey: notificationQueryKeys.inbox(portal, "all", 0, FEED_SIZE, scope),
    queryFn: ({ signal }) => fetchNotificationFeed({ portal, status: "all", page: 0, size: FEED_SIZE }, signal),
    staleTime: QUERY_POLICIES.realtime.staleTime,
    gcTime: QUERY_POLICIES.realtime.gcTime,
    refetchInterval: UNREAD_POLL_MS,
    refetchOnWindowFocus: true,
  });
  const queue = importantNotificationQueue(feed.data?.items ?? [], new Set([...snoozed, ...done]));
  const item = queue[0];
  const detail = useQuery({
    queryKey: notificationQueryKeys.detail(portal, item?.id ?? "", scope),
    queryFn: ({ signal }) => fetchNotificationDetail(item!.id, portal, signal),
    enabled: Boolean(item) && !quizActive,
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

  return (
    <ErgDialog
      open
      title={item.title}
      // Without onClose MUI ignores Escape and backdrop clicks: a required ack can only be answered with "Đã đọc".
      onClose={mustAck ? undefined : later}
      actions={
        <>
          {mustAck ? null : <ErgButton variant="text" onClick={later}>Để sau</ErgButton>}
          <ErgButton variant="contained" loading={confirm.isPending} onClick={() => confirm.mutate(item)}>Đã đọc</ErgButton>
        </>
      }
    >
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, mb: 1.5 }}>
        {priority ? <ErgStatusChip label={priority} tone={item.priorityLevel === "URGENT" ? "error" : "warning"} /> : null}
        {queue.length > 1 ? <Typography variant="caption" sx={{ color: "text.secondary", ml: "auto" }}>{`1/${queue.length}`}</Typography> : null}
      </Box>
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        {[inboxSourceLabel(item), formatDateTimeVi(item.createdAt)].filter(Boolean).join(" · ")}
      </Typography>
      <Typography variant="body1" sx={{ mt: 2, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{body}</Typography>
    </ErgDialog>
  );
}
