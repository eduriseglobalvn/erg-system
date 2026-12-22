import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { GraphQlPortal } from "@/lib/graphql-client";

import { chatKeys, openDirect, type ChatConversation } from "../api/chat-api";
import { refreshQuery } from "../realtime/refresh-query";

/** Opens (or finds) the DIRECT conversation with someone and hands its id to `onOpened`. */
export function useOpenDirect(portal: GraphQlPortal, onOpened: (conversationId: string) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => openDirect(portal, userId),
    onSuccess: (conversation) => {
      // Listed right away, so the thread opens without waiting for the refetch.
      queryClient.setQueryData<ChatConversation[]>(chatKeys.conversations(), (list) =>
        list && [conversation, ...list.filter((c) => c.id !== conversation.id)]);
      refreshQuery(queryClient, ["chat", "conversations"]);
      onOpened(conversation.id);
    },
  });
}
