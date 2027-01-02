import type { AssignmentRun } from "@/domain/school/classroom-types";
import { serverNow } from "@/lib/server-clock";

export type RunStatus = "review" | "open" | "expired" | "done";

export const STATUS_LABEL: Record<RunStatus, string> = { review: "Cần chấm", open: "Đang diễn ra", expired: "Hết hạn", done: "Hoàn thành" };
export const STATUS_TONE = { review: "warning", open: "info", expired: "neutral", done: "success" } as const;

export const dueTime = (run: AssignmentRun) => (run.dueAt ? Date.parse(run.dueAt) : Number.NaN);

export function getRunStatus(run: AssignmentRun, now = serverNow()): RunStatus {
  if (run.needsReviewCount > 0) return "review";
  if (run.completionRate >= 100) return "done";
  return dueTime(run) <= now ? "expired" : "open";
}

export const hasEnded = (run: AssignmentRun) => ["expired", "done"].includes(getRunStatus(run));

/** Scheduled for later: students cannot start it yet (the server refuses before startAt). */
export const opensLater = (run: Pick<AssignmentRun, "startAt">, now = serverNow()) => {
  const at = run.startAt ? Date.parse(run.startAt) : Number.NaN;
  return !Number.isNaN(at) && at > now;
};
