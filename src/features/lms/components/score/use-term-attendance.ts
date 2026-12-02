import { useQueries } from "@tanstack/react-query";

import { buildAttendanceSheet, classLogQueryKeys, loadClassWeek, weekStartsBetween } from "@/features/class-log";
import { todayInput } from "@/domain/formatters/format-date";
import type { ScoreBoardStudent } from "@/features/lms/api/lms-class-score-board-api";

import { studentName, termStart } from "./class-score-sheet-model";

/**
 * The class's periods of the current term from the class log (every subject of its ERG timetable), as the attendance sheet folds them.
 * shortcut: one request per school week (up to ~33 in the second term); a term endpoint when this gets slow on 3G.
 */
export function useTermAttendance(classId: string | undefined, students: readonly ScoreBoardStudent[], enabled: boolean) {
  const to = todayInput();
  const from = termStart(to);
  const weekQueries = useQueries({
    queries: (enabled && classId ? weekStartsBetween(from, to) : []).map((weekStart) => ({
      queryFn: ({ signal }: { signal: AbortSignal }) => loadClassWeek({ classId: classId ?? "", weekStart }, signal),
      queryKey: classLogQueryKeys.classWeek(classId ?? "", weekStart),
      staleTime: 60_000,
    })),
  });
  const pending = weekQueries.some((q) => q.isPending);
  const failed = weekQueries.some((q) => q.isError);
  const weeks = weekQueries.map((q) => q.data);
  // Plain fold each render: a term is a few hundred periods.
  const periods = weeks.flatMap((week) => week?.days.flatMap((day) => day.periods) ?? []);
  const weekNo = new Map(weeks.flatMap((week) => (week ? [[week.weekStart, week.weekNo] as const] : [])));
  const sheet = buildAttendanceSheet(periods, students.map((s) => ({ id: s.id, name: studentName(s) })), { from, to });
  const marks = new Map(sheet.rows.map((row) => [row.student.id, row.marks]));
  return {
    columns: sheet.columns,
    failed,
    marksOf: (studentId: string) => marks.get(studentId) ?? sheet.columns.map(() => "" as const),
    pending,
    taught: sheet.columns.filter((column) => column.period.happened).length,
    weeks: sheet.weeks.map((week) => ({ label: weekNo.has(week.weekStart) ? `Tuần ${weekNo.get(week.weekStart)}` : "Tuần", size: week.columns.length, weekStart: week.weekStart })),
  };
}

export type TermAttendance = ReturnType<typeof useTermAttendance>;
