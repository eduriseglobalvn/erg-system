import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { toast } from "sonner";

import { todayInput } from "@/domain/formatters/format-date";
import { resolveAcademicRecordIdentity } from "@/features/lms/api/lms-academic-record-query";

import { UNSENT_TOAST } from "./attendance-copy";
import { readDraft, writeDraft } from "./attendance-draft";
import { attendanceRows, exportAttendance } from "./attendance-export";
import {
  carriedMarks,
  countMarks,
  followMark,
  groupPeriods,
  initialMarks,
  lessonRun,
  markFromKey,
  periodKey,
  type AttendanceMark,
  type AttendanceStudent,
  type LessonLogPeriod,
  marksOf,
  type MarkMap,
} from "./attendance-model";
import type { UnsentAttendance } from "./attendance-outbox";
import { useAttendanceQueue, useDayPeriodsQuery, useRosterQuery } from "./attendance-query";
import { useAttendanceAutosave, type Work } from "./use-attendance-autosave";

const isIsoDate = (value: string | null): value is string => Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));

/** `?date=yyyy-MM-dd&scheduleId=` from the calendar's "Mở lớp học" link; a bad date falls back to today. */
export function readAttendanceDeepLink(searchStr: string) {
  const params = new URLSearchParams(searchStr);
  const date = params.get("date");
  return { date: isIsoDate(date) ? date : null, scheduleId: params.get("scheduleId") ?? "" };
}

/** `held`: refused or left from an earlier visit, the teacher decides. `idle`: nothing changed, so there is nothing to say. */
export type SaveState = "held" | "idle" | "queued" | "saved" | "saving";

export function usePeriodAttendance() {
  const { accountId } = resolveAcademicRecordIdentity();
  const link = readAttendanceDeepLink(useLocation().searchStr);
  const [date, setDate] = useState(() => link.date ?? todayInput());
  const [groupKey, setGroupKey] = useState<string | null>(null);
  const [openEvent, setOpenEvent] = useState(link.scheduleId);
  const [periodNo, setPeriodNo] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState<{ id: string; key: string } | null>(null);

  const dayQuery = useDayPeriodsQuery(date);
  const groups = useMemo(() => groupPeriods(dayQuery.data ?? []), [dayQuery.data]);
  const group = groups.find((item) => item.key === groupKey) ?? groups.find((item) => openEvent && item.eventId === openEvent && (periodNo === null || item.periods.some((p) => p.periodNo === periodNo))) ?? groups[0] ?? null;
  const period: LessonLogPeriod | null = group?.periods.find((item) => item.periodNo === periodNo) ?? group?.periods[0] ?? null;
  const key = period ? periodKey(period) : "";

  // Tied to the period key so switching period clears the highlighted row without an effect.
  const activeStudentId = active?.key === key ? active.id : null;
  const setActiveStudentId = useCallback((id: string | null) => setActive(id ? { id, key } : null), [key]);

  const rosterQuery = useRosterQuery(period?.classId);
  const students = useMemo(() => rosterQuery.data ?? [], [rosterQuery.data]);
  const queue = useAttendanceQueue();
  const { clash, closeClash, drop, edit, release, resolveClash, saved, work } = useAttendanceAutosave(accountId);

  /** What is not in the system yet: clicked just now, or left on this device by an earlier visit. */
  const unsaved = useCallback((target: LessonLogPeriod): Work | null => {
    const targetKey = periodKey(target);
    if (work[targetKey]) return work[targetKey];
    const stored = readDraft(accountId, targetKey);
    if (!stored?.marks) return null;
    const seenNow = stored.seen ?? { marks: initialMarks(students, target), version: target.version };
    return { ...stored, marks: stored.marks, period: target, seen: seenNow, state: queue.waiting.includes(targetKey) ? "queued" : "held", students };
  }, [accountId, queue.waiting, students, work]);
  const current = useMemo(() => (period ? unsaved(period) : null), [period, unsaved]);
  const marks = useMemo<MarkMap>(() => current?.marks ?? (period ? initialMarks(students, period) : {}), [current, period, students]);

  // Once the shell has sent a queued save its draft is gone, so the page goes back to what the system holds.
  useEffect(() => {
    for (const [queuedKey, item] of Object.entries(work)) {
      if (item.state === "queued" && !queue.waiting.includes(queuedKey) && !readDraft(accountId, queuedKey)) drop(queuedKey);
    }
  }, [accountId, drop, queue.waiting, work]);

  const visibleStudents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("vi");
    return query ? students.filter((student) => student.name.toLocaleLowerCase("vi").includes(query)) : students;
  }, [search, students]);
  const counts = useMemo(() => countMarks(students, marks), [marks, students]);

  const run = useMemo(() => (period ? lessonRun(dayQuery.data ?? [], period) : []), [dayQuery.data, period]);
  const locked = period?.locked ?? false;
  // The server opens every period of a double lesson when its first one begins.
  const started = run[0]?.started !== false;
  const editable = !locked && started && students.length > 0;
  const setMark = useCallback((studentId: string, mark: AttendanceMark) => {
    const from = marks[studentId] ?? "present";
    if (!period || !editable || from === mark) return;
    const later = run.filter((item) => item.periodNo > period.periodNo && !item.locked).flatMap((item) => {
      const own = unsaved(item);
      const next = followMark(own?.marks ?? initialMarks(students, item), studentId, from, mark);
      return next ? [changeOf(item, own, next, students)] : [];
    });
    edit([{ ...changeOf(period, current, { ...marks, [studentId]: mark }, students), followers: later.map((item) => item.period.periodNo) }, ...later]);
  }, [current, edit, editable, marks, period, run, students, unsaved]);

  /** Keys 1-4 mark the active student then move to the next row. */
  const onKeyDown = useCallback((event: { key: string; preventDefault: () => void; target: EventTarget }) => {
    if ((event.target as HTMLElement).tagName === "INPUT" || (event.target as HTMLElement).tagName === "TEXTAREA") return;
    const index = visibleStudents.findIndex((student) => student.id === activeStudentId);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = Math.min(Math.max(index + (event.key === "ArrowDown" ? 1 : -1), 0), visibleStudents.length - 1);
      setActiveStudentId(visibleStudents[next]?.id ?? null);
      return;
    }
    const mark = markFromKey(event.key);
    if (!mark || index < 0) return;
    event.preventDefault();
    setMark(visibleStudents[index].id, mark);
    setActiveStudentId(visibleStudents[Math.min(index + 1, visibleStudents.length - 1)].id);
  }, [activeStudentId, setActiveStudentId, setMark, visibleStudents]);

  /** "Áp dụng cho tiết 2": copy these marks onto the next period of the same block. */
  const nextPeriod = group?.periods.find((item) => period && item.periodNo === period.periodNo + 1) ?? null;
  const applyToNext = () => {
    if (!nextPeriod || nextPeriod.locked || !editable) return;
    edit([changeOf(nextPeriod, unsaved(nextPeriod), carriedMarks(marks), students)]);
    setPeriodNo(nextPeriod.periodNo);
  };

  /** Puts a refused save back on screen as unsaved work; saving it again replaces the kept one. */
  const reopenUnsent = ({ input }: UnsentAttendance) => {
    toast.dismiss(UNSENT_TOAST);
    const wasSeen = { marks: marksOf(input.records.map((record) => ({ ...record, status: record.seenStatus ?? record.status }))), version: input.expectedVersion ?? 0 };
    // No period or roster at hand for another day, so it goes back as the draft the page picks up when that day opens.
    drop(periodKey(input));
    writeDraft(accountId, periodKey(input), { actualPeriod: input.actualPeriod, at: Date.now(), comment: input.comment ?? "", extraPeriods: input.extraPeriods, marks: marksOf(input.records), seen: wasSeen });
    setDate(input.date);
    // The card is found by the event once the day is loaded; its key carries the first period, unknown here.
    setGroupKey(null);
    setOpenEvent(input.eventId);
    setPeriodNo(input.periodNo);
  };

  const exportExcel = () => {
    if (!period) return;
    void exportAttendance(attendanceRows(students, marks), `diem-danh-${period.className}-${period.date}-tiet-${period.periodNo}.xlsx`);
  };

  const groupWork = group?.periods.flatMap((item) => unsaved(item) ?? []) ?? [];
  const waiting = groupWork.some((item) => item.state === "waiting");
  const savedPeriods = (saved[key] ?? []).filter((no) => !groupWork.some((item) => item.period.periodNo === no));
  const saveState: SaveState = current?.state === "held" ? "held" : waiting ? "saving" : current?.state === "queued" ? "queued" : savedPeriods.length ? "saved" : "idle";

  return {
    activeStudentId,
    applyToNext,
    counts,
    date,
    dayQuery,
    dirty: groupWork.some((item) => item.state === "held"),
    discard: () => drop(key),
    editable,
    exportExcel,
    group,
    groups,
    locked,
    marks,
    nextPeriod,
    onKeyDown,
    closeClash,
    /** The period with two copies; it can be a later one than the period on screen. */
    clash: clash ? (work[clash]?.period ?? null) : null,
    discardUnsent: (item: UnsentAttendance) => { toast.dismiss(UNSENT_TOAST); drop(periodKey(item.input)); return queue.discard(item.id); },
    pendingCount: queue.waiting.length,
    period,
    reopenUnsent,
    resolveClash: (keepMine: boolean) => resolveClash(keepMine, (now, roster) => initialMarks(roster, now)),
    retry: () => { if (current && students.length) release(key, { ...current, students }); },
    rosterQuery,
    savedPeriods,
    saveState,
    search,
    selectGroup: (next: string) => { setGroupKey(next); setPeriodNo(null); },
    selectPeriod: setPeriodNo,
    setActiveStudentId,
    setDate: (value: string) => { setDate(value); setGroupKey(null); setOpenEvent(""); setPeriodNo(null); },
    setMark,
    setSearch,
    started,
    students,
    unsent: queue.refused,
    visibleStudents,
  };
}

export type PeriodAttendanceController = ReturnType<typeof usePeriodAttendance>;

function changeOf(period: LessonLogPeriod, own: Work | null, marks: MarkMap, students: readonly AttendanceStudent[]) {
  return { ...(own ?? { period, seen: { marks: initialMarks(students, period), version: period.version } }), marks, students };
}
