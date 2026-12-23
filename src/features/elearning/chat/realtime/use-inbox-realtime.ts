import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { useRealtimeTopic } from "@/lib/realtime/use-realtime-topic";

import { chatKeys } from "../api/chat-api";
import { applyPresence, applySnapshot, resetPresence, type PresenceFrame } from "./presence-store";
import { refreshQuery } from "./refresh-query";

const CONVERSATIONS = ["chat", "conversations"]; // every `kind`
const SUPPORT_QUEUES = ["chat", "support"]; // every filter

/**
 * Topic `inbox:me`: while it is followed the user counts as online. Mount it once per tab (the socket keeps one
 * handler per topic).
 */
export function useInboxRealtime(enabled: boolean): void {
  const queryClient = useQueryClient();

  useRealtimeTopic(enabled ? "inbox:me" : null, ({ type, data }) => {
    if (type === "snapshot") {
      const snapshot = data as { online: PresenceFrame[]; lastSeen?: PresenceFrame[] };
      applySnapshot(snapshot.online, snapshot.lastSeen);
      // Sent on every (re)subscribe: whatever arrived while we were away is only on the server.
      refreshQuery(queryClient, CONVERSATIONS);
      refreshQuery(queryClient, chatKeys.unread);
    } else if (type === "presence") {
      applyPresence(data as PresenceFrame);
    } else if (type === "conversation") {
      const { unreadDelta } = data as { unreadDelta: number };
      // A fetch in flight may or may not have counted this message, and with no count there is nothing to add to:
      // ask the server in both cases.
      const count = queryClient.getQueryData<number>(chatKeys.unread);
      if (count === undefined || queryClient.isFetching({ queryKey: chatKeys.unread })) refreshQuery(queryClient, chatKeys.unread);
      else queryClient.setQueryData<number>(chatKeys.unread, count + unreadDelta);
      refreshQuery(queryClient, CONVERSATIONS);
      refreshQuery(queryClient, SUPPORT_QUEUES);
    }
  });

  // Signed out or left the chat shell: what we knew about presence goes stale.
  useEffect(() => (enabled ? () => void resetPresence() : undefined), [enabled]);
}
