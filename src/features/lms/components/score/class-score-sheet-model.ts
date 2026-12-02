import { toast } from "sonner";

import type { SheetMark } from "@/features/class-log";
import {
  percentOf, type ScoreBoardAttempt, type ScoreBoardCell, type ScoreBoardColumn, type ScoreBoardStudent,
} from "@/features/lms/api/lms-class-score-board-api";

/**
 * First day of the current term: 01/09 for the first term, 16/01 for the second (also through the summer).
 * shortcut: fixed dates, not the school's own calendar; read the school year when the board can.
 */
export function termStart(today: string) {
  const [year = 1970, month = 1, day = 1] = today.split("-").map(Number);
  if (month >= 9) return `${year}-09-01`;
  if (month > 1 || day >= 16) return `${year}-01-16`;
  return `${year - 1}-09-01`;
}

/** A score as the grid shows it: a whole number on the 0–100 scale every column shares. */
export function sheetScore(attempt?: ScoreBoardAttempt) {
  const value = attempt ? percentOf(attempt) : null;
  return value === null ? "" : Math.round(value);
}

export const columnLabel = (column: ScoreBoardColumn) => (column.topicNo ? `Chủ đề ${column.topicNo}` : column.title);
export const studentName = (student: ScoreBoardStudent) => student.fullName || student.studentCode || "Học sinh";

type Cell = string | number;
/** Spreadsheet apps run text starting with = + - @ as a formula. */
const safeText = (value: string) => (/^[=+\-@]/.test(value) ? `'${value}` : value);

export type ScoreSheetExport = {
  info: string[];
  className: string;
  students: readonly ScoreBoardStudent[];
  columns: readonly ScoreBoardColumn[];
  cellOf: (studentId: string, key: string) => ScoreBoardCell | undefined;
  attendance?: { columns: readonly { date: string; periodNo: number }[]; marksOf: (studentId: string) => readonly SheetMark[] };
  remarkOf: (studentId: string) => string;
};

/** The grid as spreadsheet rows: info lines, two header rows, then one row per student. */
export function scoreSheetRows(sheet: ScoreSheetExport): Cell[][] {
  const periods = sheet.attendance?.columns ?? [];
  const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
  return [
    ...sheet.info.map((line) => [safeText(line)]),
    [],
    ["STT", "Họ và tên", "Lớp", ...periods.map((p) => ddmm(p.date)), ...sheet.columns.flatMap((c) => [safeText(`${columnLabel(c)}: ${c.title}`), ""]), "Nhận xét"],
    ["", "", "", ...periods.map((p) => `T${p.periodNo}`), ...sheet.columns.flatMap((c) => (c.testing ? ["Kiểm tra", ""] : ["Cao nhất", "Gần nhất"])), ""],
    ...sheet.students.map((student, index): Cell[] => [
      index + 1,
      safeText(studentName(student)),
      safeText(sheet.className),
      ...(sheet.attendance?.marksOf(student.id) ?? []),
      ...sheet.columns.flatMap((column) => {
        const cell = sheet.cellOf(student.id, column.key);
        // Kiểm tra counts its latest hand-in: old data can hold several (owner rule 02/12/2026).
        return column.testing ? [sheetScore(cell?.latest), ""] : [sheetScore(cell?.best), sheetScore(cell?.latest)];
      }),
      safeText(sheet.remarkOf(student.id)),
    ]),
  ];
}

export async function exportScoreSheet(rows: Cell[][], fileName: string) {
  try {
    const XLSX = await import("xlsx");
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), "Bảng điểm");
    XLSX.writeFile(workbook, fileName);
  } catch {
    toast.error("Không xuất được file Excel, thử lại.");
  }
}
