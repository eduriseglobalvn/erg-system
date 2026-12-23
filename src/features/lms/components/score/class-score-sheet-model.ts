import { toast } from "sonner";

import type { SheetMark } from "@/features/class-log";
import {
  awaitsGrading, percentOf, type ScoreBoardAttempt, type ScoreBoardCell, type ScoreBoardColumn, type ScoreBoardStudent,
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

/** A score as the grid shows it: a whole number on the 0–1000 scale students see when they hand in. */
export function sheetScore(attempt?: ScoreBoardAttempt) {
  const value = attempt ? percentOf(attempt) : null;
  return value === null ? "" : Math.round(value * 10);
}

export const columnLabel = (column: ScoreBoardColumn) => (column.topicNo ? `Chủ đề ${column.topicNo}` : column.title);
export const studentName = (student: ScoreBoardStudent) => student.fullName || student.studentCode || "Học sinh";

type Cell = string | number;
/** Spreadsheet apps run text starting with = + - @ as a formula. */
const safeText = (value: string) => (/^[=+\-@]/.test(value) ? `'${value}` : value);

export type ScoreSheetExport = {
  /** Kiểm tra sheet: one score per column; else Luyện tập: «Cao nhất | Gần nhất». */
  testing?: boolean;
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
    ["STT", "Họ và tên", "Lớp", ...periods.map((p) => ddmm(p.date)), ...sheet.columns.flatMap((c) => [safeText(`${columnLabel(c)}: ${c.title}`), ...(sheet.testing ? [] : [""])]), "Nhận xét"],
    ["", "", "", ...periods.map((p) => `T${p.periodNo}`), ...sheet.columns.flatMap(() => (sheet.testing ? ["Kiểm tra"] : ["Cao nhất", "Gần nhất"])), ""],
    ...sheet.students.map((student, index): Cell[] => [
      index + 1,
      safeText(studentName(student)),
      safeText(sheet.className),
      ...(sheet.attendance?.marksOf(student.id) ?? []),
      ...sheet.columns.flatMap((column) => {
        const cell = sheet.cellOf(student.id, column.key);
        // Kiểm tra counts its latest hand-in: old data can hold several (owner rule 02/12/2026).
        if (!sheet.testing) return [sheetScore(cell?.best), sheetScore(cell?.latest)];
        // as on screen: a provisional score of an essay still to grade is not a score yet
        return [cell && awaitsGrading(cell.latest) ? "Chờ chấm" : sheetScore(cell?.latest)];
      }),
      safeText(sheet.remarkOf(student.id)),
    ]),
  ];
}

/** One workbook, one sheet per entry (sheet name → rows). */
export async function exportScoreSheet(sheets: Record<string, Cell[][]>, fileName: string) {
  try {
    const XLSX = await import("xlsx");
    const workbook = XLSX.utils.book_new();
    for (const [name, rows] of Object.entries(sheets)) XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), name);
    XLSX.writeFile(workbook, fileName);
  } catch {
    toast.error("Không xuất được file Excel, thử lại.");
  }
}
