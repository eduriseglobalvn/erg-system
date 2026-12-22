import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import type { GraphQlPortal } from "@/lib/graphql-client";

import { chatKeys, markRead } from "../api/chat-api";
import { refreshQuery } from "./refresh-query";

/** Marks the thread read up to `messageId` once it is actually on screen. */
export function useMarkRead(portal: GraphQlPortal, conversationId: string, messageId: string | null) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!messageId) return;
    const mark = () => {
      if (document.visibilityState !== "visible") return;
      markRead(portal, conversationId, messageId).then(() => {
        refreshQuery(queryClient, ["chat", "conversations"]);
        refreshQuery(queryClient, chatKeys.unread);
      }, () => {}); // the next message or visit retries
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [portal, conversationId, messageId, queryClient]);
}
