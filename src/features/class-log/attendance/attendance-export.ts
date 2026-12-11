import { toast } from "sonner";

import { splitStudentName } from "@/domain/school/student-name-order";

import { markLabels } from "./attendance-copy";
import type { AttendanceStudent, MarkMap } from "./attendance-model";
import type { attendanceTotals, buildAttendanceSheet } from "./attendance-sheet-model";
import { shortDateVi } from "../domain/class-log-week";

type Cell = string | number;

/** Spreadsheet apps run text starting with = + - @ as a formula. */
const safeText = (value: string): string => (/^[=+\-@]/.test(value) ? `'${value}` : value);

export function attendanceRows(students: readonly AttendanceStudent[], marks: MarkMap): Cell[][] {
  return [
    ["STT", "Họ và tên đệm", "Tên", "Trạng thái"],
    ...students.map((student, index): Cell[] => {
      const name = splitStudentName(student.name);
      return [index + 1, safeText(name.family), safeText(name.given), markLabels[marks[student.id] ?? "present"]];
    }),
  ];
}

/** Month sheet as on screen: one column per period, then the K/P counts. */
export function sheetRows(sheet: ReturnType<typeof buildAttendanceSheet>): Cell[][] {
  return [
    ["STT", "Họ và tên", ...sheet.columns.map((c) => `${shortDateVi(c.date)} T${c.periodNo}`), "Vắng K", "Vắng P"],
    ...sheet.rows.map((row, index): Cell[] => [index + 1, safeText(row.student.name), ...row.marks, row.absentUnexcused, row.absentExcused]),
  ];
}

/** Term or year: one row per student, no per-day columns. */
export function totalsRows(totals: ReturnType<typeof attendanceTotals>): Cell[][] {
  return [
    ["STT", "Họ và tên", "Số buổi", "Có mặt", "Vắng K", "Vắng P", "Tỉ lệ chuyên cần (%)"],
    ...totals.rows.map((row, index): Cell[] => [index + 1, safeText(row.student.name), totals.sessions, row.present, row.absentUnexcused, row.absentExcused, row.rate ?? ""]),
  ];
}

export async function exportAttendance(rows: Cell[][], fileName: string) {
  try {
    const XLSX = await import("xlsx");
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), "Điểm danh");
    XLSX.writeFile(workbook, fileName);
  } catch {
    toast.error("Không xuất được file Excel, thử lại.");
  }
}
