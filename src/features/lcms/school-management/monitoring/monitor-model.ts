import type { MonitorTopicCount, MonitorUnit, MonitorWeek } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/**
 * Teaching quality, 0 to 100. The weights and the two levels are a proposal the owner has seen but not yet confirmed
 * (29/12/2026): change them here and every screen follows.
 */
export const QUALITY_WEIGHTS = { score: 0.4, participation: 0.25, attendance: 0.2, lessonLog: 0.15 } as const;
export const QUALITY_LEVELS = { good: 80, fair: 74 } as const;

/** Share in percent; null when there is nothing to measure, so a week off never reads as 0%. */
export function percent(part: number, whole: number): number | null {
  return whole > 0 ? (part / whole) * 100 : null;
}

const WEEK_KEYS = [
  "assigned", "done", "good", "weak", "scoreSum", "scored", "tasks", "onTime", "late", "practiceSum", "practiceCount", "testSum",
  "testCount", "turns", "excused", "absent", "lessons", "lessonsOnTime", "watch",
] as const satisfies ReadonlyArray<keyof MonitorWeek>;

export function sumWeeks(weeks: ReadonlyArray<MonitorWeek>): MonitorWeek {
  return Object.fromEntries(WEEK_KEYS.map((key) => [key, weeks.reduce((sum, week) => sum + week[key], 0)])) as MonitorWeek;
}

/** Week by week over every unit. */
export function totalWeeks(units: ReadonlyArray<MonitorUnit>, count: number): MonitorWeek[] {
  return Array.from({ length: count }, (_, i) => sumWeeks(units.flatMap((unit) => unit.weeks[i] ?? [])));
}

export function sumNow(units: ReadonlyArray<MonitorUnit>, key: Exclude<keyof MonitorUnit["now"], "periodsBehind">): number {
  return units.reduce((sum, unit) => sum + unit.now[key], 0);
}

export function sumTopics(counts: ReadonlyArray<MonitorTopicCount>): MonitorTopicCount {
  return counts.reduce(
    (a, b) => ({ assigned: a.assigned + b.assigned, done: a.done + b.done, good: a.good + b.good, weak: a.weak + b.weak }),
    { assigned: 0, done: 0, good: 0, weak: 0 },
  );
}

export const didRate = (week: MonitorWeek) => percent(week.done, week.assigned);
export const goodRate = (week: MonitorWeek) => percent(week.good, week.assigned);
export const weakRate = (week: MonitorWeek) => percent(week.weak, week.assigned);
export const missed = (week: MonitorWeek) => week.excused + week.absent;
export const absenceRate = (week: MonitorWeek) => percent(missed(week), week.turns);
export const attendanceRate = (week: MonitorWeek) => percent(week.turns - missed(week), week.turns);
export const lessonLogRate = (week: MonitorWeek) => percent(week.lessonsOnTime, week.lessons);
export const lateRate = (week: MonitorWeek) => percent(week.late, week.tasks);
/** Mean score on the 0–1000 scale of the score board. */
export const meanScore = (sum: number, count: number) => (count > 0 ? (sum / count) * 10 : null);
export const averageScore = (week: MonitorWeek) => meanScore(week.scoreSum, week.scored);
export const leftRate = (unit: MonitorUnit) => percent(unit.now.left, unit.studentCount + unit.now.left);

/**
 * Weighted mean of the parts that have figures. A school that marks no attendance is judged on the rest, but without any
 * work or score there is nothing to call quality.
 */
export function quality(week: MonitorWeek): number | null {
  const known = qualityParts(week);
  return known && weighted(known);
}

type QualityPart = readonly [key: keyof typeof QUALITY_WEIGHTS, value: number];
const weighted = (parts: ReadonlyArray<QualityPart>) => parts.reduce((sum, [key, value]) => sum + QUALITY_WEIGHTS[key] * value, 0) / parts.reduce((sum, [key]) => sum + QUALITY_WEIGHTS[key], 0);

function qualityParts(week: MonitorWeek): QualityPart[] | null {
  const score = week.scored > 0 ? week.scoreSum / week.scored : null;
  const participation = didRate(week);
  if (score === null && participation === null) return null;
  const parts = [["score", score], ["participation", participation], ["attendance", attendanceRate(week)], ["lessonLog", lessonLogRate(week)]] as const;
  return parts.flatMap(([key, value]) => (value === null ? [] : [[key, value] as const]));
}

/**
 * Quality week by week, every week judged on the parts the latest one has. A week that misses one of them is null: the
 * weeks before a school marked attendance would otherwise be another formula, and the step to it not a real change.
 */
export function qualityTrend(weeks: ReadonlyArray<MonitorWeek>): Array<number | null> {
  const all = weeks.map(qualityParts);
  const keys = all.findLast((parts) => parts !== null)?.map(([key]) => key) ?? [];
  return all.map((parts) => {
    const same = parts?.filter(([key]) => keys.includes(key)) ?? [];
    return same.length > 0 && same.length === keys.length ? weighted(same) : null;
  });
}

export type QualityLevel = "good" | "fair" | "review" | "none";
export const QUALITY_META: Record<QualityLevel, { color: string; label: string }> = {
  good: { color: t.monitor.best, label: "Tốt" },
  fair: { color: t.monitor.good, label: "Khá" },
  review: { color: t.monitor.weak, label: "Cần xem lại" },
  none: { color: t.monitor.excused, label: "Chưa có số liệu" },
};

/** Judged on the rounded figure, the one people read. */
export function qualityLevel(value: number | null): QualityLevel {
  if (value === null) return "none";
  const shown = Math.round(value);
  return shown >= QUALITY_LEVELS.good ? "good" : shown >= QUALITY_LEVELS.fair ? "fair" : "review";
}

export const lastWeek = (unit: { weeks: ReadonlyArray<MonitorWeek> }) => unit.weeks[unit.weeks.length - 1];

const whole = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });
const tenth = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
export const NO_DATA = "—";
export const formatCount = (value: number | null) => (value === null ? NO_DATA : whole.format(value));
export const formatPercent = (value: number | null) => (value === null ? NO_DATA : `${whole.format(value)}%`);
export const formatPercent1 = (value: number | null) => (value === null ? NO_DATA : `${tenth.format(value)}%`);
export const formatTenth = (value: number) => tenth.format(value);

export type Change = { good: boolean | null; text: string };
/** Difference to an earlier figure; `good` null when it did not move. */
export function change(now: number | null, before: number | null, upIsGood: boolean, format: (value: number) => string = formatTenth): Change | null {
  if (now === null || before === null) return null;
  const difference = now - before;
  if (Math.abs(difference) < 0.05) return { good: null, text: "không đổi" };
  return { good: difference > 0 === upIsGood, text: `${difference > 0 ? "+" : "−"}${format(Math.abs(difference))}` };
}

/** "2026-12-21" as "21/12". */
export const dayMonth = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
/** "THCS Lê Lợi", "ERG Phú Nhuận": short enough for a bar's label. */
export const shortSchoolName = (name: string) => name.replace(/^Trung tâm /, "");

/** Top of an axis with four equal, readable steps that holds `max`. */
export function niceTop(max: number): number {
  const quarter = max / 4;
  if (quarter <= 1) return 4;
  const scale = 10 ** Math.floor(Math.log10(quarter));
  const steps = scale === 1 ? [2, 3, 4, 5, 6, 8, 10] : [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  return (steps.find((step) => step * scale >= quarter) ?? 10) * scale * 4;
}
