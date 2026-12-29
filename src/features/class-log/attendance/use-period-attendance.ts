import { useCallback, useMemo, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { toast } from "sonner";

import { todayInput } from "@/domain/formatters/format-date";
import { resolveAcademicRecordIdentity } from "@/features/lms/api/lms-academic-record-query";

import { UNSENT_TOAST, attendanceCopy, attendanceErrorCode, attendanceErrorMessage, attendanceSavedMessage } from "./attendance-copy";
import { lessonsOf, splitLessons } from "../domain/class-log-model";
import { clearDraft, readDraft, writeDraft } from "./attendance-draft";
import { attendanceRows, exportAttendance } from "./attendance-export";
import {
  buildSaveInput,
  carriedMarks,
  countMarks,
  groupPeriods,
  initialMarks,
  markFromKey,
  periodKey,
  type AttendanceMark,
  type LessonLogPeriod,
  marksOf,
  type MarkMap,
  type SeenPeriod,
} from "./attendance-model";
import type { UnsentAttendance } from "./attendance-outbox";
import { useAttendanceQueue, useCurriculumRows, useDayPeriodsQuery, useRosterQuery, useSaveAttendanceAndLog } from "./attendance-query";

type LogDraft = { actualPeriod?: number; extraPeriods?: number[]; comment?: string };

const isIsoDate = (value: string | null): value is string => Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));

/** `?date=yyyy-MM-dd&scheduleId=` from the calendar's "Mở lớp học" link; a bad date falls back to today. */
export function readAttendanceDeepLink(searchStr: string) {
  const params = new URLSearchParams(searchStr);
  const date = params.get("date");
  return { date: isIsoDate(date) ? date : null, scheduleId: params.get("scheduleId") ?? "" };
}

export function usePeriodAttendance() {
  const { accountId } = resolveAcademicRecordIdentity();
  const link = readAttendanceDeepLink(useLocation().searchStr);
  const [date, setDate] = useState(() => link.date ?? todayInput());
  const [groupKey, setGroupKey] = useState<string | null>(null);
  const [openEvent, setOpenEvent] = useState(link.scheduleId);
  const [periodNo, setPeriodNo] = useState<number | null>(null);
  const [edits, setEdits] = useState<Record<string, MarkMap>>({});
  const [logs, setLogs] = useState<Record<string, LogDraft>>({});
  const [savedAt, setSavedAt] = useState<Record<string, number>>({});
  /** What each edited period held when its editing began: a refetch in the background must not pass for having seen it. */
  const [seen, setSeen] = useState<Record<string, SeenPeriod>>({});
  /** The period whose save met someone else's change; the teacher decides which copy stays. */
  const [clash, setClash] = useState<string | null>(null);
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
  const curriculum = useCurriculumRows(period?.classId, period?.subjectName, period?.subjectId);
  const mutation = useSaveAttendanceAndLog(date);
  const queue = useAttendanceQueue();

  // Draft of this period left on the device (offline, or the tab was closed before saving).
  const stored = useMemo(() => (key ? readDraft(accountId, key) : null), [accountId, key]);
  const marks = useMemo<MarkMap>(
    () => edits[key] ?? stored?.marks ?? (period ? initialMarks(students, period) : {}),
    [edits, key, period, stored, students],
  );
  const seenNow = useMemo<SeenPeriod | undefined>(
    () => seen[key] ?? stored?.seen ?? (period && students.length ? { marks: initialMarks(students, period), version: period.version } : undefined),
    [key, period, seen, stored, students],
  );
  const draft = useMemo<LogDraft>(
    () => logs[key] ?? { actualPeriod: stored?.actualPeriod, extraPeriods: stored?.extraPeriods, comment: stored?.comment },
    [key, logs, stored],
  );
  const actualPeriod = draft.actualPeriod ?? period?.actualPeriod ?? 1;
  const comment = draft.comment ?? period?.comment ?? "";
  const extraPeriods = useMemo(() => draft.extraPeriods ?? period?.extraPeriods ?? [], [draft.extraPeriods, period?.extraPeriods]);
  const lessons = useMemo(() => lessonsOf({ actualPeriod, extraPeriods }), [actualPeriod, extraPeriods]);
  const unchanged = period ? lessons.join() === lessonsOf(period).join() : false;
  const titles = lessons.flatMap((lesson) => curriculum.data?.find((row) => row.period === lesson)?.title ?? []);
  const lessonTitle = (titles.length ? titles.join("; ") : unchanged ? period?.lessonTitle : null) ?? null;
  const draftAt = savedAt[key] ?? stored?.at ?? null;
  const dirty = key in savedAt || (stored !== null && !(key in edits));

  const visibleStudents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("vi");
    return query ? students.filter((student) => student.name.toLocaleLowerCase("vi").includes(query)) : students;
  }, [search, students]);
  const counts = useMemo(() => countMarks(students, marks), [marks, students]);

  const persist = (next: { log?: LogDraft; marks?: MarkMap }) => {
    const at = Date.now();
    writeDraft(accountId, key, { at, ...(next.log ?? draft), marks: next.marks ?? marks, seen: seenNow });
    if (seenNow) setSeen((current) => ({ ...current, [key]: current[key] ?? seenNow }));
    setSavedAt((current) => ({ ...current, [key]: at }));
  };

  const locked = period?.locked ?? false;
  const setMark = useCallback((studentId: string, mark: AttendanceMark) => {
    if (locked) return;
    const next = { ...marks, [studentId]: mark };
    setEdits((current) => ({ ...current, [key]: next }));
    const at = Date.now();
    writeDraft(accountId, key, { at, ...draft, marks: next, seen: seenNow });
    if (seenNow) setSeen((current) => ({ ...current, [key]: current[key] ?? seenNow }));
    setSavedAt((current) => ({ ...current, [key]: at }));
  }, [accountId, draft, key, locked, marks, seenNow]);

  /** Keys 1-4 mark the active student then move to the next row. */
  const onKeyDown = useCallback((event: { currentTarget: EventTarget; key: string; preventDefault: () => void; target: EventTarget }) => {
    if ((event.target as HTMLElement).tagName === "INPUT" || (event.target as HTMLElement).tagName === "TEXTAREA") return;
    const index = visibleStudents.findIndex((student) => student.id === activeStudentId);
    // The list is a grid: left/right move by one pupil, up/down by one row.
    const columns = getComputedStyle(event.currentTarget as Element).gridTemplateColumns.split(" ").length;
    const step = { ArrowDown: columns, ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns }[event.key];
    if (step) {
      event.preventDefault();
      const next = Math.min(Math.max(index < 0 ? 0 : index + step, 0), visibleStudents.length - 1);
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
    if (!nextPeriod || nextPeriod.locked) return;
    const nextKey = periodKey(nextPeriod);
    const carried = carriedMarks(marks);
    setEdits((current) => ({ ...current, [nextKey]: carried }));
    const nextSeen = seen[nextKey] ?? { marks: initialMarks(students, nextPeriod), version: nextPeriod.version };
    setSeen((current) => ({ ...current, [nextKey]: nextSeen }));
    writeDraft(accountId, nextKey, { at: Date.now(), marks: carried, seen: nextSeen });
    setPeriodNo(nextPeriod.periodNo);
  };

  const patchLog = (patch: LogDraft) => {
    if (locked) return;
    const next = { ...draft, ...patch };
    setLogs((current) => ({ ...current, [key]: next }));
    persist({ log: next });
  };

  const forget = () => {
    clearDraft(accountId, key);
    setEdits((current) => omit(current, key));
    setLogs((current) => omit(current, key));
    setSavedAt((current) => omit(current, key));
    setSeen((current) => omit(current, key));
  };

  const save = async (over = seenNow): Promise<boolean> => {
    if (!period || locked) return false;
    if (rosterQuery.isPending) {
      toast.error("Chưa tải được danh sách lớp nên chưa lưu được. Kiểm tra mạng rồi thử lại.");
      return false;
    }
    try {
      const result = await mutation.mutateAsync(buildSaveInput(period, students, marks, { actualPeriod, comment, extraPeriods }, over));
      const pending = result.status === "pending";
      // Edits stay on screen until the refetch. Offline the draft stays too: it goes once the queued save is in.
      if (pending) writeDraft(accountId, key, { actualPeriod, at: result.mutation.createdAt, comment, extraPeriods, marks, seen: over });
      else {
        clearDraft(accountId, key);
        setSeen((current) => omit(current, key));
      }
      setEdits((current) => ({ ...current, [key]: marks }));
      setLogs((current) => ({ ...current, [key]: { actualPeriod, comment, extraPeriods } }));
      setSavedAt((current) => omit(current, key));
      toast.success(result.status === "pending" ? "Đã lưu trên máy, sẽ đồng bộ khi có mạng." : attendanceSavedMessage(result.value));
      return true;
    } catch (error) {
      const code = attendanceErrorCode(error);
      // Nothing typed is thrown away: the teacher chooses between the two copies.
      if (code === "STALE_VERSION" || code === "STALE_ATTENDANCE") setClash(key);
      else toast.error(attendanceErrorMessage(error));
      return false;
    }
  };

  /** Answers the clash: write over the other change (as it is now), or drop what is on screen and show it. */
  const resolveClash = async (keepMine: boolean) => {
    const { data, isError } = await dayQuery.refetch();
    const now = data?.find((item) => periodKey(item) === key);
    if (isError || !now) {
      toast.error(attendanceCopy.loadError);
      return;
    }
    setClash(null);
    if (keepMine) await save({ marks: initialMarks(students, now), version: now.version });
    else forget();
  };

  /** Puts a refused save back on screen as unsaved work; saving it again replaces the kept one. */
  const reopenUnsent = ({ input }: UnsentAttendance) => {
    toast.dismiss(UNSENT_TOAST);
    const unsentKey = periodKey(input);
    const kept = marksOf(input.records);
    const wasSeen = { marks: marksOf(input.records.map((record) => ({ ...record, status: record.seenStatus ?? record.status }))), version: input.expectedVersion ?? 0 };
    const at = Date.now();
    writeDraft(accountId, unsentKey, { actualPeriod: input.actualPeriod, at, comment: input.comment ?? "", extraPeriods: input.extraPeriods, marks: kept, seen: wasSeen });
    setEdits((current) => ({ ...current, [unsentKey]: kept }));
    setLogs((current) => ({ ...current, [unsentKey]: { actualPeriod: input.actualPeriod, comment: input.comment ?? "", extraPeriods: input.extraPeriods } }));
    setSeen((current) => ({ ...current, [unsentKey]: wasSeen }));
    setSavedAt((current) => ({ ...current, [unsentKey]: at }));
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

  return {
    actualPeriod,
    activeStudentId,
    applyToNext,
    comment,
    counts,
    curriculumRows: curriculum.data ?? [],
    date,
    dayQuery,
    dirty,
    draftAt,
    exportExcel,
    group,
    groups,
    lessonTitle,
    lessons,
    marks,
    nextPeriod,
    onKeyDown,
    closeClash: () => setClash(null),
    clash: clash !== null && clash === key,
    discardUnsent: (id: string) => { toast.dismiss(UNSENT_TOAST); return queue.discard(id); },
    pendingCount: queue.waiting,
    period,
    reopenUnsent,
    resolveClash,
    rosterQuery,
    save: () => save(),
    saving: mutation.isPending,
    search,
    selectGroup: (next: string) => { setGroupKey(next); setPeriodNo(null); },
    selectPeriod: setPeriodNo,
    setActiveStudentId,
    setActualPeriod: (value: number) => patchLog({ actualPeriod: value }),
    setLessons: (picked: number[]) => patchLog(splitLessons(picked)),
    setComment: (value: string) => patchLog({ comment: value }),
    setDate: (value: string) => { setDate(value); setGroupKey(null); setOpenEvent(""); setPeriodNo(null); },
    setMark,
    setSearch,
    students,
    unsent: queue.refused,
    visibleStudents,
  };
}

export type PeriodAttendanceController = ReturnType<typeof usePeriodAttendance>;

function omit<T>(record: Record<string, T>, key: string): Record<string, T> {
  const { [key]: _removed, ...rest } = record;
  return rest;
}
