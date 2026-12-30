import type { InboxItem } from "./inbox-filters";

/** One line of the admin inbox: a single message, or every message one person sent to support. `items` is newest first. */
export type InboxGroup = { key: string; items: InboxItem[]; unread: number };

/**
 * Support messages of one sender become one line (the title is the sender's name); anything else stays a line of its
 * own. Groups keep the place of their newest message.
 */
export function groupBySender(items: InboxItem[]): InboxGroup[] {
  const groups = new Map<string, InboxGroup>();
  for (const item of items) {
    const key = item.eventType === "CHAT_MESSAGE" ? `chat:${item.title}` : item.id;
    const group = groups.get(key) ?? { key, items: [], unread: 0 };
    group.items.push(item);
    if (item.unread) group.unread += 1;
    groups.set(key, group);
  }
  return [...groups.values()];
}
