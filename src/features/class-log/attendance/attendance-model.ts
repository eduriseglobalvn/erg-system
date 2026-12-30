import { foldSearchText } from "@/domain/formatters/search-text";
import type { JsonValue } from "@/platform/offline";

/** The four taps of the board: Co mat / Muon / Vang K / Vang P. */
export type AttendanceMark = "present" | "late" | "absentUnexcused" | "absentExcused";

export const ATTENDANCE_MARKS: readonly AttendanceMark[] = ["present", "late", "absentUnexcused", "absentExcused"];

/** Keyboard 1-4 in the same order as the buttons. */
export function markFromKey(key: string): AttendanceMark | null {
  const index = Number(key) - 1;
  return Number.isInteger(index) && index >= 0 && index < ATTENDANCE_MARKS.length ? ATTENDANCE_MARKS[index] : null;
}

const API_STATUS: Record<AttendanceMark, string> = {
  absentExcused: "EXCUSED",
  absentUnexcused: "ABSENT",
  late: "LATE",
  present: "PRESENT",
};

export function toApiStatus(mark: AttendanceMark): string {
  return API_STATUS[mark];
}

export type LessonLogAbsentee = { excused: boolean; shortName: string; studentId: string };

export type LessonLogPeriod = {
  absentees: LessonLogAbsentee[];
  actualPeriod: number;
  /** Only on the answer of a save: the periods whose attendance it wrote, this one and the later ones it was copied to. */
  attendancePeriods?: number[];
  /** The timetable received the period only after its day; absent in a cached copy from before the field. */
  backfilled?: boolean;
  classId: string;
  className: string;
  comment: string | null;
  date: string;
  eventId: string;
  /** Further KCT periods taught in the same period; absent in a cached copy from before the field. */
  extraPeriods?: number[];
  happened: boolean;
  late: boolean;
  /** Absent in a cached copy from before the field. */
  lateStudents?: { shortName: string; studentId: string }[];
  lessonTitle: string | null;
  /** Phòng đào tạo confirmed the week; absent in a cached copy from before the field. */
  locked?: boolean;
  periodNo: number;
  ppctPeriod: number;
  /** Attendance opens when the lesson begins; absent in a cached copy from before the field. */
  started?: boolean;
  status: "PENDING" | "CONFIRMED";
  subjectId?: string | null;
  subjectName: string;
  teacherName?: string | null;
  version: number;
};

export type AttendanceStudent = { id: string; name: string };

export type MarkMap = Record<string, AttendanceMark>;

export const periodKey = (period: Pick<LessonLogPeriod, "date" | "eventId" | "periodNo">) =>
  `${period.eventId}:${period.date}:${period.periodNo}`;

/** Only absent and late students are listed, so everyone else starts as present (default "Có mặt"). */
export function initialMarks(students: readonly AttendanceStudent[], { absentees, lateStudents = [] }: Pick<LessonLogPeriod, "absentees" | "lateStudents">): MarkMap {
  const late = new Set(lateStudents.map((item) => item.studentId));
  const absent = new Map(absentees.map((item) => [item.studentId, item.excused]));
  return Object.fromEntries(students.map((student) => [
    student.id,
    absent.has(student.id) ? (absent.get(student.id) ? "absentExcused" : "absentUnexcused") : late.has(student.id) ? "late" : "present",
  ])) as MarkMap;
}

export function countMarks(students: readonly AttendanceStudent[], marks: MarkMap): Record<AttendanceMark, number> {
  const counts: Record<AttendanceMark, number> = { absentExcused: 0, absentUnexcused: 0, late: 0, present: 0 };
  for (const student of students) counts[marks[student.id] ?? "present"] += 1;
  return counts;
}

/** Marks carried to the next period of a double lesson: a student who came late to the first is present by then. */
export function carriedMarks(marks: MarkMap): MarkMap {
  return Object.fromEntries(Object.entries(marks).map(([studentId, mark]) => [studentId, carried(mark)]));
}

const carried = (mark: AttendanceMark): AttendanceMark => (mark === "late" ? "present" : mark);

/** By part of the name, or by the exact class number ("1" is pupil 1, not also 10 to 19). */
export function searchStudents(students: AttendanceStudent[], search: string): AttendanceStudent[] {
  const query = foldSearchText(search);
  if (/^\d+$/.test(query)) return students.filter((_, index) => index + 1 === Number(query));
  return query ? students.filter((student) => foldSearchText(student.name).includes(query)) : students;
}

export const sameMarks = (students: readonly AttendanceStudent[], a: MarkMap, b: MarkMap) =>
  students.every(({ id }) => (a[id] ?? "present") === (b[id] ?? "present"));

/**
 * The back-to-back periods of one class and subject around `period`, in order: a double lesson, as one event or as one per period.
 * shortcut: the day has no session here, so a lesson running across the noon break counts as one; stop at the session once the API sends it.
 */
export function lessonRun(periods: readonly LessonLogPeriod[], period: LessonLogPeriod): LessonLogPeriod[] {
  const same = new Map(periods.filter((item) => item.classId === period.classId && item.subjectId === period.subjectId).map((item) => [item.periodNo, item]));
  let first = period.periodNo;
  while (same.has(first - 1)) first -= 1;
  const run: LessonLogPeriod[] = [];
  for (let no = first; same.has(no); no += 1) run.push(same.get(no)!);
  return run;
}

/**
 * One student's new mark carried to a later period of the same lesson, or null when that period keeps its own. The server
 * copies marks only on the first save, so with every click saved the later periods have to follow each change.
 */
export function followMark(later: MarkMap, studentId: string, from: AttendanceMark, to: AttendanceMark): MarkMap | null {
  if (carried(from) === carried(to) || (later[studentId] ?? "present") !== carried(from)) return null;
  return { ...later, [studentId]: carried(to) };
}

export type RailGroup = {
  classId: string;
  className: string;
  eventId: string;
  key: string;
  periods: LessonLogPeriod[];
  subjectName: string;
};

/** Consecutive periods of the same event merge into one card ("Tiết 1–2"). */
export function groupPeriods(periods: readonly LessonLogPeriod[]): RailGroup[] {
  const sorted = [...periods].sort((a, b) => a.periodNo - b.periodNo);
  const groups: RailGroup[] = [];
  for (const period of sorted) {
    const last = groups[groups.length - 1];
    const prev = last?.periods[last.periods.length - 1];
    if (last && last.eventId === period.eventId && prev && prev.periodNo + 1 === period.periodNo) {
      last.periods.push(period);
      continue;
    }
    groups.push({
      classId: period.classId,
      className: period.className,
      eventId: period.eventId,
      key: `${period.eventId}:${period.periodNo}`,
      periods: [period],
      subjectName: period.subjectName,
    });
  }
  return groups;
}

export function periodRangeLabel(periods: readonly Pick<LessonLogPeriod, "periodNo">[]): string {
  const first = periods[0]?.periodNo;
  const last = periods[periods.length - 1]?.periodNo;
  if (first === undefined || last === undefined) return "";
  return first === last ? `Tiết ${first}` : `Tiết ${first}–${last}`;
}

export type SaveAttendanceAndLogInput = {
  actualPeriod: number;
  /** Omitted by saves queued before several lessons per period: the server then keeps what it has. */
  extraPeriods?: number[];
  comment?: string;
  date: string;
  eventId: string;
  expectedVersion?: number;
  periodNo: number;
  /** `seenStatus`: the mark the teacher started from; the server refuses the save if someone changed it since. */
  records: Array<{ seenStatus?: string; status: string; studentId: string }>;
};

/** What the period held when the teacher began to edit it. */
export type SeenPeriod = { marks: MarkMap; version: number };

export function buildSaveInput(
  period: Pick<LessonLogPeriod, "date" | "eventId" | "periodNo" | "version">,
  students: readonly AttendanceStudent[],
  marks: MarkMap,
  log: { actualPeriod: number; comment: string; extraPeriods?: number[] },
  seen?: SeenPeriod,
): SaveAttendanceAndLogInput {
  const comment = log.comment.trim();
  return {
    actualPeriod: log.actualPeriod,
    ...(log.extraPeriods ? { extraPeriods: log.extraPeriods } : {}),
    ...(comment ? { comment } : {}),
    date: period.date,
    eventId: period.eventId,
    expectedVersion: seen?.version ?? period.version,
    periodNo: period.periodNo,
    records: students.map((student) => ({
      ...(seen ? { seenStatus: toApiStatus(seen.marks[student.id] ?? "present") } : {}),
      status: toApiStatus(marks[student.id] ?? "present"),
      studentId: student.id,
    })),
  };
}

/** The marks of a save kept on the device, to put them back on screen. */
export function marksOf(records: SaveAttendanceAndLogInput["records"]): MarkMap {
  return Object.fromEntries(records.map(({ status, studentId }) => [studentId, ATTENDANCE_MARKS.find((mark) => API_STATUS[mark] === status) ?? "present"]));
}

/** Positive = teaching behind the PPCT. */
export function ppctLag(period: Pick<LessonLogPeriod, "actualPeriod" | "extraPeriods" | "ppctPeriod">): number {
  return period.ppctPeriod - Math.max(period.actualPeriod, ...(period.extraPeriods ?? []));
}

/**
 * Outbox key = eventId + date + periodNo, plus a content hash so a corrected re-save of the same
 * period is queued instead of failing as an idempotency conflict.
 */
export function saveIdempotencyKey(input: SaveAttendanceAndLogInput): string {
  const body = JSON.stringify([input.records, input.actualPeriod, input.comment ?? "", ...(input.extraPeriods?.length ? [input.extraPeriods] : [])]);
  let hash = 5381;
  for (let i = 0; i < body.length; i += 1) hash = ((hash * 33) ^ body.charCodeAt(i)) >>> 0;
  return `attendance-log:${input.eventId}:${input.date}:${input.periodNo}:${hash.toString(36)}`;
}

export const toJsonPayload = (input: SaveAttendanceAndLogInput) => input as unknown as JsonValue;

const WEEKDAYS = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

/** "Thứ 5 12/11" from yyyy-MM-dd, parsed as a local date so GMT+7 does not shift the day. */
export function shortDateLabel(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return "";
  const day = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return `${WEEKDAYS[day.getDay()]} ${m[3]}/${m[2]}`;
}
