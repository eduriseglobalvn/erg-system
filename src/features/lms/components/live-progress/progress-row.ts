import { compareStudentNames } from "@/domain/school/student-name-order";
import type { LivePresence } from "@/features/lms/components/assignment-progress-live";

export type ProgressStatus = "completed" | "inprogress" | "notstarted";

export type StudentProgressRow = {
  id: string;
  name: string;
  /** Account id for notifications; absent when the source has none. */
  userId?: string;
  className: string;
  progress: number;
  score: number | null;
  scoreMax?: number;
  status: ProgressStatus;
  timestamp: string;
  /** Live only, while the attempt runs: working / tab hidden / idle / player closed. */
  presence?: LivePresence;
  /** Live only: "Câu 3/10 · 2 đúng · 1 sai". */
  detail?: string;
  /** Live only: per-question codes in package order (assignment-progress-marks). */
  marks?: string;
  /** Live only: 0-based question the player shows while connected (the student's order, shuffled or not). */
  current?: number;
  /** Live only: times the player was opened and times the student left its tab. */
  opens?: number;
  tabLeaves?: number;
  /** Anti-cheat counters the player reported on hand-in (absent before it, or from an old player). */
  integrity?: IntegrityCounters;
};

/** Counter name → count, as the quiz player's integrity_summary event sends them. */
export type IntegrityCounters = Readonly<Record<string, number>>;

const INTEGRITY_LABELS: ReadonlyArray<[string, string]> = [
  ["focusLostCount", "mất tập trung"],
  ["pasteBlockedCount", "dán bị chặn"],
  ["untrustedClickCount", "click giả lập"],
  ["fastAnswerCount", "trả lời quá nhanh"],
  ["uniformClickCount", "click đều bất thường"],
  // Set by the server when the same attempt is opened on a second device.
  ["otherDeviceCount", "mở trên thiết bị khác (nghi làm hộ)"],
];

/** "dán bị chặn 2 · click giả lập 5" from the hand-in counters; "" when every count is zero. */
export function integrityNote(integrity: IntegrityCounters | null | undefined) {
  return INTEGRITY_LABELS.filter(([key]) => (integrity?.[key] ?? 0) > 0).map(([key, label]) => `${label} ${integrity?.[key]}`).join(" · ");
}

export type ProgressFilter = "all" | "attention" | ProgressStatus;

export const progressStatusCopy: Record<ProgressStatus, string> = {
  completed: "Đã nộp",
  inprogress: "Đang làm",
  notstarted: "Chưa mở",
};

export const presenceCopy: Record<LivePresence, { label: string; tone: "warning" | "neutral" | "error" }> = {
  active: { label: "Đang làm", tone: "warning" },
  away: { label: "Rời tab", tone: "error" },
  idle: { label: "Đang treo", tone: "neutral" },
  left: { label: "Đã thoát", tone: "error" },
};

// Closed the player mid-attempt first, then stuck, then on another tab; working, handed in, never opened last.
const PRESENCE_RANK: Record<LivePresence, number> = { left: 0, idle: 1, away: 2, active: 3 };

export function attentionRank(row: Pick<StudentProgressRow, "presence" | "status">) {
  if (row.status === "inprogress") return PRESENCE_RANK[row.presence ?? "active"];
  return row.status === "completed" ? 4 : 5;
}

export const needsAttention = (row: Pick<StudentProgressRow, "presence" | "status">) => attentionRank(row) < PRESENCE_RANK.active;

/** "Cần chú ý" first, then by name; stable for rows of the same rank. */
export function byAttention<T extends Pick<StudentProgressRow, "name" | "presence" | "status">>(rows: readonly T[]): T[] {
  return [...rows].sort((left, right) => attentionRank(left) - attentionRank(right) || compareStudentNames(left.name, right.name));
}

export function matchesFilter(row: Pick<StudentProgressRow, "presence" | "status">, filter: ProgressFilter) {
  if (filter === "all") return true;
  if (filter === "attention") return needsAttention(row);
  return row.status === filter;
}
