import type { NotificationFeedItem } from "@/features/notifications/api/notification-types";
import { teacherDisplayName } from "@/domain/formatters/format-honorific";
import { isSchoolMessage, needsAck, priorityLabel } from "@/features/notifications/components/inbox-filters";

import type { QuestionThreadSummary } from "../api/student-question-thread-api";

export type InboxChip = "ALL" | "UNREAD" | "THREAD" | "NOTICE" | "RANK";
export const INBOX_CHIPS: ReadonlyArray<{ id: InboxChip; label: string }> = [
  { id: "ALL", label: "Tất cả" },
  { id: "UNREAD", label: "Chưa đọc" },
  { id: "THREAD", label: "Hỏi giáo viên" },
  { id: "NOTICE", label: "Thông báo" },
  { id: "RANK", label: "Thi đua" },
];

export type InboxEntryKind = "THREAD" | "CLASS" | "DISCUSSION" | "RANK" | "CENTER" | "REMINDER" | "HOMEWORK" | "RESULT" | "SYSTEM";
/** Why a row stands out: "Khẩn" is red, the rest amber. */
export type InboxFlag = { label: string; tone: "error" | "warning" };
export type InboxEntry = {
  /** Unique across both sources: `thread:<id>` or `note:<id>`. */
  key: string;
  kind: InboxEntryKind;
  title: string;
  preview: string;
  at: string;
  unread: boolean;
  flag: InboxFlag | null;
  /** Kept at the top of the list until read (and confirmed, when the sender asked for it). */
  pinned: boolean;
  thread?: QuestionThreadSummary;
  notification?: NotificationFeedItem;
};

const RANK_EVENT = /leaderboard|rank|badge|tier|xp|streak/i;

export function notificationKind(item: NotificationFeedItem): InboxEntryKind {
  if (RANK_EVENT.test(item.eventType)) return "RANK";
  if (/discussion/i.test(item.eventType)) return "DISCUSSION";
  // Automated notices say what they are about instead of all reading "Hệ thống".
  if (/reminder/i.test(item.eventType)) return "REMINDER";
  if (isSchoolMessage(item)) return item.campaignId || !item.senderName ? "CENTER" : "CLASS";
  if (/assignment|homework/i.test(item.eventType)) return "HOMEWORK";
  if (/attempt|graded/i.test(item.eventType)) return "RESULT";
  return "SYSTEM";
}

function noteFlag(item: NotificationFeedItem): InboxFlag | null {
  if (item.priorityLevel === "URGENT") return { label: "Khẩn", tone: "error" };
  if (needsAck(item)) return { label: "Cần xác nhận", tone: "warning" };
  const label = priorityLabel(item);
  return label ? { label, tone: "warning" } : null;
}

export function threadTitle(thread: QuestionThreadSummary) {
  const teacher = teacherDisplayName(thread.teacherName, thread.teacherGender);
  return thread.status === "ANSWERED" ? `${teacher} đã trả lời câu ${thread.questionIndex}` : `Bạn hỏi câu ${thread.questionIndex}`;
}

/**
 * One list: what must be seen first (urgent, important, to confirm, a teacher's new answer), then newest first. A thread is unread while the server says so; `seenThreads` hides it at once when the student
 * opens it, before the mark-read round trip returns.
 */
export function mergeInboxEntries(threads: ReadonlyArray<QuestionThreadSummary>, notes: ReadonlyArray<NotificationFeedItem>, seenThreads: ReadonlySet<string>): InboxEntry[] {
  const fromThreads: InboxEntry[] = threads.map((thread) => {
    const unread = thread.unread && !seenThreads.has(thread.id);
    const answered = unread && thread.status === "ANSWERED";
    return {
      key: `thread:${thread.id}`,
      kind: "THREAD",
      title: threadTitle(thread),
      preview: thread.lastMessagePreview ?? thread.questionPrompt ?? "",
      at: thread.lastMessageAt ?? "",
      unread,
      flag: answered ? { label: "Thầy cô trả lời", tone: "warning" } : null,
      pinned: answered,
      thread,
    };
  });
  const fromNotes: InboxEntry[] = notes.map((item) => {
    const flag = noteFlag(item);
    return {
      key: `note:${item.id}`, kind: notificationKind(item), title: item.title, preview: item.bodyPreview, at: item.createdAt, unread: item.unread,
      flag, pinned: Boolean(flag) && (item.unread || needsAck(item)), notification: item,
    };
  });
  return [...fromThreads, ...fromNotes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || Date.parse(b.at || "0") - Date.parse(a.at || "0"));
}

const CHIP_MATCH: Record<InboxChip, (entry: InboxEntry) => boolean> = {
  ALL: () => true,
  UNREAD: (entry) => entry.unread || entry.pinned,
  THREAD: (entry) => entry.kind === "THREAD",
  NOTICE: (entry) => entry.kind !== "THREAD" && entry.kind !== "RANK",
  RANK: (entry) => entry.kind === "RANK",
};

export const filterInboxEntries = (entries: ReadonlyArray<InboxEntry>, chip: InboxChip) => entries.filter(CHIP_MATCH[chip]);
