import { formatDateVi } from "@/domain/formatters/format-date";
import type { AssignmentRun, ClassroomStudent } from "@/domain/school/classroom-types";

export type ReportPeriod = "7" | "30" | "all";

const DAY_MS = 86_400_000;

/** Keeps runs whose due date falls inside the period; runs without a due date are kept. */
export function filterRunsByPeriod(runs: AssignmentRun[], period: ReportPeriod, now: Date = new Date()): AssignmentRun[] {
  if (period === "all") return runs;
  const since = now.getTime() - Number(period) * DAY_MS;
  return runs.filter((run) => {
    const due = run.dueAt ? Date.parse(run.dueAt) : Number.NaN;
    return Number.isNaN(due) || due >= since;
  });
}

const clampRate = (rate: number) => Math.round(Math.max(0, Math.min(100, rate)));

const dueTime = (run: AssignmentRun) => (run.dueAt ? Date.parse(run.dueAt) : Number.NaN) || Number.POSITIVE_INFINITY;

/** One row per assignment, the latest due date first; assignments without one are still open and lead. */
export function completionRows(runs: AssignmentRun[]) {
  return [...runs]
    .sort((left, right) => (dueTime(left) === dueTime(right) ? 0 : dueTime(right) - dueTime(left)))
    .map((run) => ({ due: run.dueAt ? formatDateVi(run.dueAt).slice(0, 5) : "", id: run.id, rate: clampRate(run.completionRate), title: run.title }));
}

/** Color band of a completion rate: good ≥ 80, fair 50–79, low < 50. */
export function completionBand(rate: number): "good" | "fair" | "low" {
  return rate >= 80 ? "good" : rate >= 50 ? "fair" : "low";
}

/** Header numbers of the report: run count, hand-ins, mean completion (null when no runs), runs ≥ 80%. */
export function summarizeRuns(runs: AssignmentRun[]) {
  const rates = runs.map((run) => clampRate(run.completionRate));
  return {
    average: rates.length ? Math.round(rates.reduce((sum, rate) => sum + rate, 0) / rates.length) : null,
    count: runs.length,
    good: rates.filter((rate) => completionBand(rate) === "good").length,
    submitted: runs.reduce((sum, run) => sum + run.submittedCount, 0),
  };
}

/**
 * Students whose hand-ins average under 50%, weakest first. Someone who has handed nothing in has no score to judge,
 * so they are not here; the assignment progress page lists them.
 */
export function studentsNeedingSupport(students: ClassroomStudent[]): ClassroomStudent[] {
  return students
    .filter((student) => student.completedAssignments > 0 && completionBand(student.averageScore) === "low")
    .sort((left, right) => left.averageScore - right.averageScore);
}

/** Students with at least one hand-in, per range of their average (0–100); the lowest range is the one to look at. */
export function scoreBands(students: ClassroomStudent[]) {
  const scored = students.filter((student) => student.completedAssignments > 0).map((student) => student.averageScore);
  return [
    { from: 0, label: "Dưới 50", low: true, to: 50 },
    { from: 50, label: "50–59", low: false, to: 60 },
    { from: 60, label: "60–69", low: false, to: 70 },
    { from: 70, label: "70–79", low: false, to: 80 },
    { from: 80, label: "80–100", low: false, to: Number.POSITIVE_INFINITY },
  ].map(({ from, label, low, to }) => ({ count: scored.filter((score) => score >= from && score < to).length, label, low }));
}

export function topStudents(students: ClassroomStudent[], limit = 5) {
  return students
    .filter((student) => student.completedAssignments > 0 && completionBand(student.averageScore) !== "low")
    .sort((left, right) => right.averageScore - left.averageScore)
    .slice(0, limit);
}
