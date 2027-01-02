import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

import { useRealtimeTopic } from "@/lib/realtime/use-realtime-topic";
import { getAuthScope } from "@/platform/auth/api/auth-storage";

import { chatKeys, type ChatConversation, type ChatMessage } from "../api/chat-api";
import { patchLists, patchQuery, refreshQuery } from "./refresh-query";

const TYPING_SHOWN_MS = 4_000;
const TYPING_SEND_GAP_MS = 2_000;
// Both lists hold `ChatConversation[]`.
const CONVERSATION_LISTS = [["chat", "conversations"], ["chat", "support"]];

/**
 * Topic `chat:<id>`: keeps the `chatKeys.messages(id)` cache (`ChatMessage[]`, oldest first) live. Mount it once per
 * conversation (the socket keeps one handler per topic).
 */
export function useChatConversation(conversationId: string | null): { typingUserIds: string[]; sendTyping(): void } {
  const queryClient = useQueryClient();
  const [typing, setTyping] = useState<{ conversationId: string | null; userIds: string[] }>({ conversationId, userIds: [] });
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const sentAt = useRef(0);

  function patchMessages(id: string, patch: (messages: ChatMessage[]) => ChatMessage[]) {
    const queryKey = chatKeys.messages(id);
    const apply = () => queryClient.setQueryData<ChatMessage[]>(queryKey, (messages) => messages && patch(messages));
    patchQuery(queryClient, queryKey, apply);
  }

  function hideTyping(userId: string) {
    clearTimeout(timers.current.get(userId));
    setTyping((prev) => ({ ...prev, userIds: prev.userIds.filter((other) => other !== userId) }));
  }

  function showTyping(id: string, userId: string) {
    clearTimeout(timers.current.get(userId));
    setTyping((prev) => {
      const userIds = prev.conversationId === id ? prev.userIds : [];
      return { conversationId: id, userIds: userIds.includes(userId) ? userIds : [...userIds, userId] };
    });
    timers.current.set(userId, setTimeout(() => hideTyping(userId), TYPING_SHOWN_MS));
  }

  const { send, status } = useRealtimeTopic(conversationId ? `chat:${conversationId}` : null, ({ type, data }) => {
    const id = conversationId!;
    const me = getAuthScope().accountId;
    if (type === "message") {
      // Unlike GraphQL, the socket carries `link` as a JSON object already.
      const message = data as ChatMessage;
      hideTyping(message.senderId);
      patchMessages(id, (messages) => (messages.some((m) => m.id === message.id) ? messages : [...messages, message]));
    } else if (type === "hidden") {
      const { messageId } = data as { messageId: string };
      const hide = (m: ChatMessage): ChatMessage => (m.id === messageId ? { ...m, attachmentIds: [], attachments: [], body: "", hidden: true, link: null, reactions: [] } : m);
      patchMessages(id, (messages) => messages.map(hide));
      patchLists<ChatConversation[]>(queryClient, CONVERSATION_LISTS[0], (list) => list.map((c) => (c.lastMessage?.id === messageId ? { ...c, lastMessage: hide(c.lastMessage) } : c)));
    } else if (type === "reaction") {
      const { messageId, userId, on, reactions, emoji } = data as { messageId: string; userId: string; on: boolean; reactions?: ChatMessage["reactions"]; emoji?: string };
      patchMessages(id, (messages) => messages.map((m) =>
        m.id === messageId ? { ...m, reactions: reactions ?? m.reactions, myReaction: userId === me ? (on ? emoji ?? null : null) : m.myReaction } : m));
    } else if (type === "read") {
      const { userId, messageId } = data as { userId: string; messageId: string };
      for (const queryKey of CONVERSATION_LISTS) {
        patchLists<ChatConversation[]>(queryClient, queryKey, (list) => list.map((c) => c.id !== id ? c : {
          ...c,
          participants: c.participants.map((p) => (p.userId === userId ? { ...p, lastReadMessageId: messageId } : p)),
        }));
      }
    } else if (type === "typing") {
      const { userId } = data as { userId: string };
      if (userId !== me) showTyping(id, userId); // the server echoes to the sender too
    }
  });

  // There is no snapshot on this topic: whatever was sent before the (re)subscribe has to be fetched.
  useEffect(() => {
    if (conversationId && status === "open") refreshQuery(queryClient, chatKeys.messages(conversationId));
  }, [conversationId, status, queryClient]);

  useEffect(() => {
    const running = timers.current;
    sentAt.current = 0;
    return () => {
      running.forEach(clearTimeout);
      running.clear();
      setTyping({ conversationId: null, userIds: [] });
    };
  }, [conversationId]);

  const sendTyping = useCallback(() => {
    const now = Date.now();
    if (now - sentAt.current >= TYPING_SEND_GAP_MS && send("typing", {})) sentAt.current = now;
  }, [send]);

  return { typingUserIds: typing.conversationId === conversationId ? typing.userIds : [], sendTyping };
}
