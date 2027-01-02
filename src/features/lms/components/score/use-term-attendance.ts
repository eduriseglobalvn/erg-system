import { useQuery } from "@tanstack/react-query";

import { buildAttendanceSheet, classLogQueryKeys, loadClassYear, schoolWeekNo } from "@/features/class-log";
import { todayInput } from "@/domain/formatters/format-date";
import type { ScoreBoardStudent } from "@/features/lms/api/lms-class-score-board-api";

import { studentName, termStart } from "./class-score-sheet-model";

/** The class's periods of the current term from the class log (every subject of its ERG timetable), as the attendance sheet folds them. */
export function useTermAttendance(classId: string | undefined, students: readonly ScoreBoardStudent[], enabled: boolean) {
  const to = todayInput();
  const from = termStart(to);
  const year = useQuery({
    enabled: enabled && Boolean(classId),
    queryFn: ({ signal }) => loadClassYear({ classId: classId ?? "", date: to }, signal),
    queryKey: classLogQueryKeys.classYear(classId ?? "", to, ""),
    staleTime: 60_000,
  });
  const yearFrom = year.data?.from;
  // Plain fold each render: a year is a few hundred periods, the sheet keeps the term's.
  const sheet = buildAttendanceSheet(year.data?.periods ?? [], students.map((s) => ({ id: s.id, name: studentName(s) })), { from, to });
  const marks = new Map(sheet.rows.map((row) => [row.student.id, row.marks]));
  return {
    columns: sheet.columns,
    failed: year.isError,
    marksOf: (studentId: string) => marks.get(studentId) ?? sheet.columns.map(() => "" as const),
    pending: year.isLoading,
    taught: sheet.columns.filter((column) => column.period.happened).length,
    weeks: sheet.weeks.map((week) => {
      const no = yearFrom ? schoolWeekNo(yearFrom, week.weekStart) : 0;
      return { label: no > 0 ? `Tuần ${no}` : "Tuần", size: week.columns.length, weekStart: week.weekStart };
    }),
  };
}

export type TermAttendance = ReturnType<typeof useTermAttendance>;
