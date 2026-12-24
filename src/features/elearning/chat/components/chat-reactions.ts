import type { ChatMessage } from "../api/chat-api";

/** The reactions the backend accepts, in the order the picker shows them. */
export const CHAT_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "😡"] as const;

/** The message as it will look once I react with `emoji` ("" removes mine): shown at once, before the server answers. */
export function withMyReaction(message: ChatMessage, emoji: string): ChatMessage {
  const previous = message.myReaction ?? "";
  if (previous === emoji) return message;
  const counts = new Map((message.reactions ?? []).map((r) => [r.emoji, r.count]));
  if (previous) counts.set(previous, (counts.get(previous) ?? 1) - 1);
  if (emoji) counts.set(emoji, (counts.get(emoji) ?? 0) + 1);
  const reactions = [...counts].filter(([, count]) => count > 0).map(([key, count]) => ({ emoji: key, count })).sort((a, b) => b.count - a.count);
  return { ...message, reactions, myReaction: emoji || null };
}
