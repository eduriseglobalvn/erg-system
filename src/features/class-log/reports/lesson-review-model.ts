import type { ClassLogPeriod, ClassLogReview } from "../api/class-log-api";
import { owed } from "../domain/class-log-model";

export type ReviewRow = { key: string; period: ClassLogPeriod; schoolName: string; teachers: { id: string; name: string }[] };

/** One table out of the teachers' logs, by day and period; a period with two main teachers is one row naming both. */
export function reviewRows(reviews: ReadonlyArray<ClassLogReview>): ReviewRow[] {
  const rows = new Map<string, ReviewRow>();
  for (const review of reviews) {
    for (const period of review.periods) {
      const key = `${period.eventId}|${period.date}|${period.periodNo}`;
      const row = rows.get(key) ?? { key, period, schoolName: review.approval.schoolName, teachers: [] };
      row.teachers.push({ id: review.teacherId, name: review.teacherName });
      rows.set(key, row);
    }
  }
  return [...rows.values()].sort((a, b) =>
    a.period.date.localeCompare(b.period.date) || a.period.periodNo - b.period.periodNo || a.schoolName.localeCompare(b.schoolName, "vi") || a.period.className.localeCompare(b.period.className, "vi", { numeric: true }));
}

/** Periods logged and periods the teachers still owe; the ones not taught yet count for neither. */
export function reviewStats(rows: ReadonlyArray<ReviewRow>) {
  return { confirmed: rows.filter((r) => r.period.status === "CONFIRMED").length, pending: rows.filter((r) => owed(r.period)).length };
}
