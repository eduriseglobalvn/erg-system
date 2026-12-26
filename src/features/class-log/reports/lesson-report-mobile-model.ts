import type { ClassLogPeriod, ClassLogWeek } from "../api/class-log-api";
import { classLogText } from "../domain/class-log-copy";
import { lessonsOf, splitLessons } from "../domain/class-log-model";
import { shortDateVi, weekdayVi } from "../domain/class-log-week";

/** The consecutive periods of one timetable event on one day ("Tiết 1–2"): what a teacher reports in one go. */
export type PeriodGroup = {
  key: string;
  date: string;
  className: string;
  subjectName: string;
  periods: ClassLogPeriod[];
  confirmed: boolean;
  late: boolean;
  /** No period of this event has ended yet. */
  upcoming: boolean;
  /** The lesson has begun: it can be reported only from then on. */
  started: boolean;
  /** Phòng đào tạo confirmed the week: nothing of it can change. */
  locked: boolean;
  /** The timetable received the event only after its day: nothing is owed for it. */
  backfilled: boolean;
};

export type DayDot = "ok" | "late" | "miss" | "none";

/**
 * Periods grouped by event and day, in time order. A group keeps all its periods; one with none
 * ended yet is `upcoming`.
 */
export function groupPeriods(week: ClassLogWeek): PeriodGroup[] {
  const groups = new Map<string, PeriodGroup>();
  for (const day of [...week.days].sort((a, b) => a.date.localeCompare(b.date))) {
    for (const p of [...day.periods].sort((a, b) => a.periodNo - b.periodNo)) {
      const key = `${p.eventId}|${p.date}`;
      const group = groups.get(key) ?? { key, date: p.date, className: p.className, subjectName: p.subjectName, periods: [], confirmed: true, late: false, upcoming: true, started: p.started, locked: p.locked, backfilled: true };
      group.upcoming &&= !p.happened;
      group.backfilled &&= p.backfilled;
      group.periods.push(p);
      group.confirmed &&= p.status === "CONFIRMED";
      group.late ||= p.late;
      groups.set(key, group);
    }
  }
  return [...groups.values()];
}

/** The dot under a day of the strip: something waiting wins, then late, then done. */
export function dayDot(groups: ReadonlyArray<PeriodGroup>, date: string): DayDot {
  const day = groups.filter((g) => g.date === date && !g.upcoming);
  if (day.length === 0) return "none";
  if (day.some((g) => !g.confirmed && !g.backfilled)) return "miss";
  if (day.every((g) => !g.confirmed)) return "none";
  return day.some((g) => g.late) ? "late" : "ok";
}

export const periodSpan = (g: PeriodGroup) => {
  const first = g.periods[0]?.periodNo ?? 0;
  const last = g.periods[g.periods.length - 1]?.periodNo ?? first;
  return first === last ? `Tiết ${first}` : `Tiết ${first}–${last}`;
};

/** "T5 12/11 · Tiết 1–2" (weekday as T2…T7, CN). */
export function whenText(g: PeriodGroup) {
  const name = weekdayVi(g.date);
  return `${name === "Chủ nhật" ? "CN" : `T${name.slice(-1)}`} ${shortDateVi(g.date)} · ${periodSpan(g)}`;
}

/** One line per period: "T10 · Bài 7 · …". */
export const lessonLines = (g: PeriodGroup) =>
  g.periods.map((p) => `T${lessonsOf(p).join(", ")} · ${p.lessonTitle || classLogText.noLesson}`);

/** Every lesson already saved for the slot, ascending: what the sheet opens with. */
export const pickedLessons = (g: PeriodGroup) => [...new Set(g.periods.flatMap(lessonsOf))].sort((a, b) => a - b);

/** "T12, T13" for the save button of the sheet. */
export const lessonsLabel = (picked: readonly number[]) => picked.map((p) => `T${p}`).join(", ");

/**
 * The lessons picked for a slot of `count` periods, period by period: one lesson each in order, the last period takes
 * all that remain (several lessons in one period); with fewer lessons than periods the last lesson carries on.
 */
export function assignLessons(picked: readonly number[], count: number) {
  const sorted = [...new Set(picked)].sort((a, b) => a - b);
  return Array.from({ length: count }, (_, i) => {
    const own = i < count - 1 ? sorted.slice(i, i + 1) : sorted.slice(i);
    return splitLessons(own.length ? own : sorted.slice(-1));
  });
}
