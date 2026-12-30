import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { attendanceErrorCode, attendanceErrorMessage } from "./attendance-copy";
import { clearDraft, writeDraft, type AttendanceDraft } from "./attendance-draft";
import { buildSaveInput, carriedMarks, periodKey, sameMarks, type AttendanceStudent, type LessonLogPeriod, type MarkMap, type SeenPeriod } from "./attendance-model";
import { dayPeriodsOptions, useSaveAttendanceAndLog } from "./attendance-query";

export const AUTOSAVE_DELAY_MS = 800;

/** `waiting` goes out by itself, `queued` waits for the network in the outbox, `held` waits for the teacher (refused, or left from an earlier visit). */
export type WorkState = "held" | "queued" | "waiting";
export type Work = AttendanceDraft & {
  marks: MarkMap;
  period: LessonLogPeriod;
  /** Later periods of the same lesson that got the same change. */
  followers?: number[];
  /** The save was tried again on a newer copy of the log once; a second refusal goes to the teacher. */
  retried?: boolean;
  seen: SeenPeriod;
  state: WorkState;
  students: readonly AttendanceStudent[];
};
export type WorkMap = Record<string, Work>;

const omit = <T>(record: Record<string, T>, key: string): Record<string, T> => {
  const { [key]: _removed, ...rest } = record;
  return rest;
};

/** Earliest period first: the server copies the first save of a double lesson onto the later periods. */
const nextWaiting = (work: WorkMap) =>
  Object.entries(work)
    .filter(([, item]) => item.state === "waiting")
    .sort(([, a], [, b]) => a.period.date.localeCompare(b.period.date) || a.period.periodNo - b.period.periodNo)[0]?.[0];

/**
 * Saves attendance by itself, 800 ms after the last click, one request at a time. What is not in the system yet stays in a
 * draft on the device, so a closed tab or a refused save loses nothing.
 */
export function useAttendanceAutosave(accountId: string) {
  const queryClient = useQueryClient();
  const { mutateAsync } = useSaveAttendanceAndLog();
  const [work, setWork] = useState<WorkMap>({});
  const [saved, setSaved] = useState<Record<string, number[]>>({});
  const [clash, setClash] = useState<string | null>(null);
  const live = useRef(work);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const commit = useCallback((next: WorkMap) => {
    live.current = next;
    setWork(next);
  }, []);
  const put = useCallback((key: string, item: Work) => {
    const { actualPeriod, at, comment, extraPeriods, marks, seen } = item;
    writeDraft(accountId, key, { actualPeriod, at, comment, extraPeriods, marks, seen });
    commit({ ...live.current, [key]: item });
  }, [accountId, commit]);
  const drop = useCallback((key: string) => {
    clearDraft(accountId, key);
    commit(omit(live.current, key));
  }, [accountId, commit]);

  const freshPeriod = useCallback(async ({ date, eventId, periodNo }: LessonLogPeriod) => {
    const day = await queryClient.fetchQuery({ ...dayPeriodsOptions(accountId, date), staleTime: 0 });
    return day.find((item) => item.eventId === eventId && item.periodNo === periodNo);
  }, [accountId, queryClient]);

  const send = useCallback(async (key: string) => {
    const sent = live.current[key];
    if (!sent) return;
    const { period } = sent;
    try {
      const result = await mutateAsync(buildSaveInput(period, sent.students, sent.marks, {
        actualPeriod: sent.actualPeriod ?? period.actualPeriod,
        comment: sent.comment ?? period.comment ?? "",
        extraPeriods: sent.extraPeriods ?? period.extraPeriods ?? [],
      }, sent.seen));
      const now = live.current[key];
      if (result.status === "pending") {
        // A click made meanwhile is newer than what was queued; it goes out next and replaces it.
        if (now === sent) put(key, { ...sent, at: result.mutation.createdAt, state: "queued" });
        return;
      }
      if (now && now !== sent) put(key, { ...now, period: result.value, seen: { marks: sent.marks, version: result.value.version } });
      else drop(key);
      const written = result.value.attendancePeriods ?? [];
      const copied = carriedMarks(sent.marks);
      for (const [otherKey, other] of Object.entries(live.current)) {
        const p = other.period;
        if (otherKey === key || p.date !== period.date || p.classId !== period.classId || p.subjectId !== period.subjectId || !written.includes(p.periodNo)) continue;
        // The server has just given this period the same marks: nothing left to send unless it was edited on its own.
        if (sameMarks(other.students, other.marks, copied)) drop(otherKey);
        else put(otherKey, { ...other, seen: { ...other.seen, marks: copied } });
      }
      setSaved((current) => ({ ...current, [key]: [...new Set([period.periodNo, ...written, ...(sent.followers ?? [])])].sort((a, b) => a - b) }));
    } catch (error) {
      const code = attendanceErrorCode(error);
      const now = live.current[key] ?? sent;
      if (code === "STALE_VERSION" && !now.retried && now.comment === undefined && now.actualPeriod === undefined) {
        // Only the lesson or the comment changed elsewhere, and this page does not edit those: take them and send the marks again.
        const newer = await freshPeriod(period).catch(() => undefined);
        if (newer) {
          put(key, { ...(live.current[key] ?? now), period: newer, retried: true, seen: { ...now.seen, version: newer.version } });
          return;
        }
      }
      put(key, { ...(live.current[key] ?? now), state: "held" });
      if (code === "STALE_VERSION" || code === "STALE_ATTENDANCE") setClash(key);
      else toast.error(attendanceErrorMessage(error));
    }
  }, [drop, freshPeriod, mutateAsync, put]);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    if (busy.current) return; // the loop below also takes what was clicked meanwhile
    busy.current = true;
    try {
      for (let key = nextWaiting(live.current); key; key = nextWaiting(live.current)) await send(key);
    } finally {
      busy.current = false;
    }
  }, [send]);

  useEffect(() => {
    const now = () => { if (timer.current !== undefined) void flush(); };
    const hidden = () => { if (document.visibilityState === "hidden") now(); };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", now);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", now);
      now(); // leaving the page sends the last click instead of dropping it
    };
  }, [flush]);

  /** New marks of one or more periods. A period held for the teacher stays held: only its button sends it. */
  const edit = useCallback((changes: ReadonlyArray<Omit<Work, "at" | "state"> & { state?: WorkState }>) => {
    const at = Date.now();
    for (const change of changes) {
      const key = periodKey(change.period);
      const before = live.current[key];
      const held = (change.state ?? before?.state) === "held";
      put(key, { ...change, ...(before ? { period: before.period, seen: before.seen } : {}), at, retried: false, state: held ? "held" : "waiting" });
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), AUTOSAVE_DELAY_MS);
  }, [flush, put]);

  /** «Lưu» on a held period. */
  const release = useCallback((key: string, item: Work) => {
    put(key, { ...item, retried: false, state: "waiting" });
    void flush();
  }, [flush, put]);

  /** Answers the clash: write over the other change (as it is now), or drop what is on screen and show it. */
  const resolveClash = async (keepMine: boolean, marksNow: (period: LessonLogPeriod, students: readonly AttendanceStudent[]) => MarkMap) => {
    const item = clash ? live.current[clash] : undefined;
    if (!clash || !item) return setClash(null);
    const newer = await freshPeriod(item.period).catch(() => undefined);
    if (!newer) {
      toast.error("Không tải được dữ liệu.");
      return;
    }
    setClash(null);
    if (keepMine) release(clash, { ...item, period: newer, seen: { marks: marksNow(newer, item.students), version: newer.version } });
    else drop(clash);
  };

  return { clash, closeClash: () => setClash(null), drop, edit, release, resolveClash, saved, work };
}
