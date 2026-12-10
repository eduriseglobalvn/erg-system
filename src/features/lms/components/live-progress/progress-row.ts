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
};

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
