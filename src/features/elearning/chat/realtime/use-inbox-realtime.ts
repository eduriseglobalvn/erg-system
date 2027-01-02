import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { useRealtimeTopic } from "@/lib/realtime/use-realtime-topic";

import { chatKeys } from "../api/chat-api";
import { applyPresence, applySnapshot, resetPresence, type PresenceFrame } from "./presence-store";
import { refreshSoon } from "./refresh-query";

const CONVERSATIONS = ["chat", "conversations"]; // every `kind`
const SUPPORT_QUEUES = ["chat", "support"]; // every filter
const LOCK_SPREAD_MS = 2_000;

/**
 * Topic `inbox:me`: while it is followed the user counts as online. Mount it once per tab (the socket keeps one
 * handler per topic).
 */
export function useInboxRealtime(enabled: boolean): void {
  const queryClient = useQueryClient();
  const lockTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useRealtimeTopic(enabled ? "inbox:me" : null, ({ type, data }) => {
    if (type === "snapshot") {
      const snapshot = data as { online: PresenceFrame[]; lastSeen?: PresenceFrame[] };
      applySnapshot(snapshot.online, snapshot.lastSeen);
      // Sent on every (re)subscribe: whatever arrived while we were away is only on the server.
      refreshSoon(queryClient, CONVERSATIONS);
      refreshSoon(queryClient, chatKeys.unread);
    } else if (type === "presence") {
      applyPresence(data as PresenceFrame);
    } else if (type === "conversation") {
      const { unreadDelta } = data as { unreadDelta: number };
      // A fetch in flight may or may not have counted this message, and with no count there is nothing to add to:
      // ask the server in both cases.
      const count = queryClient.getQueryData<number>(chatKeys.unread);
      if (count === undefined || queryClient.isFetching({ queryKey: chatKeys.unread })) refreshSoon(queryClient, chatKeys.unread);
      else queryClient.setQueryData<number>(chatKeys.unread, count + unreadDelta);
      refreshSoon(queryClient, CONVERSATIONS);
      refreshSoon(queryClient, SUPPORT_QUEUES);
    } else if (type === "locks") {
      // Chat between students was locked or opened. Every online student hears it at once, so they ask the server spread out.
      clearTimeout(lockTimer.current);
      lockTimer.current = setTimeout(() => refreshSoon(queryClient, CONVERSATIONS), Math.random() * LOCK_SPREAD_MS);
    }
  });

  // Signed out or left the chat shell: what we knew about presence goes stale.
  useEffect(() => (enabled ? () => void resetPresence() : undefined), [enabled]);
  useEffect(() => () => clearTimeout(lockTimer.current), []);
}
