import { useEffect, useState } from "react";

import type { RealtimeFrame } from "@/lib/realtime/realtime-client";
import { useRealtimeTopic } from "@/lib/realtime/use-realtime-topic";

/** One student's row on `progress:<assignmentId>` (teacher only): counts so far and the player's presence. */
export type LiveProgressRow = {
  studentId: string;
  attemptId?: string;
  status?: string;
  answered?: number;
  total?: number;
  correct?: number;
  wrong?: number;
  lastActivityAt?: string;
  connected?: boolean;
  hidden?: boolean;
  /** 0-based question the player shows, in the student's order (shuffled or not). */
  index?: number | null;
  /** Runtime id of that question: places it in package order for the grid. Absent from an old player. */
  question?: string | null;
  /** One code per question in quiz order: c đúng, w sai, p chờ chấm, - chưa làm (see assignment-progress-marks). */
  marks?: string;
  /** Times the player was opened (one per page load) and times the student switched away from its tab. */
  opens?: number;
  tabLeaves?: number;
  /** Anti-cheat counters stored on hand-in; null until the student submits. */
  integrity?: Readonly<Record<string, number>> | null;
  /** Since when the tab is hidden; null while it is in front. */
  leftAt?: string | null;
};

/** "away": the player is open but its tab is hidden (the student switched tab or app). */
export type LivePresence = "active" | "away" | "idle" | "left";
export type LiveRows = Record<string, LiveProgressRow>;

/** No save, question change or tab switch for this long: the student is "Đang treo". */
export const LIVE_IDLE_AFTER_MS = 3 * 60_000;
const EMPTY: LiveRows = {};

const running = (row: LiveProgressRow) => !row.status || row.status === "in_progress";

/**
 * A `snapshot` (sent on every subscribe, also after a reconnect; running attempts plus every other student's latest
 * hand-in) replaces the running rows and keeps rows that already ended live; a `row` merges into that student's row
 * (presence rows carry no counts or marks).
 */
export function mergeLiveFrame(current: LiveRows, frame: RealtimeFrame): LiveRows {
  const data = frame.data as { rows?: LiveProgressRow[] } | LiveProgressRow | undefined;
  if (frame.type === "snapshot") {
    const next: LiveRows = {};
    for (const [id, row] of Object.entries(current)) if (!running(row)) next[id] = row;
    for (const row of (data as { rows?: LiveProgressRow[] } | undefined)?.rows ?? []) {
      if (row?.studentId) next[row.studentId] = row;
    }
    return next;
  }
  if (frame.type === "row") {
    const row = data as LiveProgressRow | undefined;
    if (!row?.studentId) return current;
    return { ...current, [row.studentId]: { ...current[row.studentId], ...row } };
  }
  return current;
}

/** Null once the attempt ended. "left": the player is closed and nothing was saved recently (another server node). */
export function livePresence(row: LiveProgressRow | undefined, nowMs: number): LivePresence | null {
  if (!row || !running(row)) return null;
  const last = row.lastActivityAt ? Date.parse(row.lastActivityAt) : Number.NaN;
  const quiet = !Number.isFinite(last) || nowMs - last > LIVE_IDLE_AFTER_MS;
  if (!row.connected) return quiet ? "left" : "active";
  if (row.hidden) return "away";
  return quiet ? "idle" : "active";
}

/**
 * Follows the teacher topic of one assignment. `status` is null without a topic; `rejected` when the server
 * refused it (no permission / out of scope), so the page shows no live badge. `now` ticks so "Đang treo" appears.
 */
export function useAssignmentLiveProgress(assignmentId: string | null) {
  const [state, setState] = useState<{ id: string; rows: LiveRows; rejected: boolean }>({ id: "", rows: EMPTY, rejected: false });
  const [now, setNow] = useState(() => Date.now());
  const { status } = useRealtimeTopic(assignmentId ? `progress:${assignmentId}` : null, (frame) => {
    if (!assignmentId) return;
    setState((current) => {
      const own = current.id === assignmentId ? current : { id: assignmentId, rows: EMPTY, rejected: false };
      if (frame.type === "error") return { ...own, rejected: true };
      return { ...own, rows: mergeLiveFrame(own.rows, frame) };
    });
  });
  useEffect(() => {
    if (!assignmentId) return;
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [assignmentId]);
  const own = state.id === assignmentId;
  return {
    now,
    rejected: own && state.rejected,
    rows: own ? state.rows : EMPTY,
    status,
  };
}
