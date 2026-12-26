import type { Workbook, Worksheet } from "exceljs";
import { toast } from "sonner";

import { formatDateVi } from "@/domain/formatters/format-date";
import { teachingSheetTokens as sheetStyle } from "@/themes/teaching-sheet-tokens";
import type { TeachingExport, TeachingMonthSheet, TeachingPeriodRow, TeachingRole } from "../../api/timekeeping-teaching-api";
import { confirmationText, teachingTitle } from "./teaching-copy";
import { monthRange } from "./teaching-model";
import { sortPeriods, TOTAL_COLUMNS } from "./total-columns";

type Cell = string | number;
type Merge = { s: { r: number; c: number }; e: { r: number; c: number } };
export type SheetSpec = { name: string; rows: Cell[][]; merges: Merge[]; total?: boolean };

/** Rows above the data of a Total sheet: two company lines, the title, a blank row and the header. */
const HEAD_ROWS = 5;
const MONTH_COLUMNS = ["Stt", "Trường liên kết", "Họ và tên giáo viên", "Môn dạy", "Lớp dạy"];

/** Spreadsheet apps run text starting with = + - @ as a formula. */
const safeText = (value: string | undefined): string => {
  const text = value ?? "";
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
};

const pad = (row: Cell[], length: number): Cell[] => [...row, ...Array.from({ length: Math.max(0, length - row.length) }, () => "")];
const wide = (r: number, last: number): Merge => ({ s: { r, c: 0 }, e: { r, c: last } });

/** «Total» / «Total TG», laid out as the sample: titles, header on row 5, one full row per period (no merged days, so filters work: BUG-117). */
export function totalSheet(periods: readonly TeachingPeriodRow[], role: TeachingRole): SheetSpec {
  const width = TOTAL_COLUMNS.length;
  const rows: Cell[][] = [
    pad(["CTY TNHH EDURISE GLOBAL"], width),
    pad(["TRUNG TÂM TIN HỌC ERG"], width),
    pad([teachingTitle("total", role)], width),
    pad([], width),
    TOTAL_COLUMNS.map((c) => c.label),
    ...sortPeriods(periods).map((row) => TOTAL_COLUMNS.map((c) => {
      const value = c.value(row);
      return typeof value === "number" ? value : safeText(value);
    })),
    // Blank row first, so the total stays out of the autofilter range.
    pad([], width),
    pad([`Tổng cộng · ${periods.length} tiết`], width),
  ];
  // The sample centres the company lines over A:F and the title over A:L.
  const merges: Merge[] = [wide(0, 5), wide(1, 5), wide(2, width - 2), wide(rows.length - 1, width - 1)];
  return { name: role === "ASSISTANT" ? "Total TG" : "Total", rows, merges, total: true };
}

/** «Tháng MM» / «TG Tháng MM»: 3 header lines, one column per week (however many the month has), a total row. */
export function monthSheet(sheet: TeachingMonthSheet, role: TeachingRole): SheetSpec {
  const month = sheet.month ?? "";
  const weeks = sheet.weeks ?? [];
  const items = sheet.rows ?? [];
  const width = MONTH_COLUMNS.length + weeks.length + 3;
  const range = monthRange(month);
  const weekSum = (i: number) => items.reduce((sum, r) => sum + (r.weekTotals?.[i] ?? 0), 0);
  const rows: Cell[][] = [
    pad([teachingTitle("month", role)], width),
    pad([`(Từ ngày ${formatDateVi(range.from)} đến ${formatDateVi(range.to)})`], width),
    pad([`Quyền Trưởng phòng ĐT · ${weeks.length} tuần`], width),
    [...MONTH_COLUMNS, ...weeks.map((w) => w.label ?? ""), "Tổng số tiết", "Ghi chú", "GV xác nhận"],
  ];
  items.forEach((r, i) => {
    rows.push([
      i + 1,
      safeText(r.schoolName),
      safeText(r.teacherName),
      safeText(r.subjectName),
      safeText(r.classNames),
      ...weeks.map((_, w) => r.weekTotals?.[w] || ""),
      r.total ?? 0,
      safeText(r.note ?? r.confirmation?.issueNote),
      confirmationText(r.confirmation?.status, r.confirmation?.confirmedAt).label,
    ]);
  });
  rows.push(pad(["Tổng cộng", "", "", "", "", ...weeks.map((_, w) => weekSum(w)), items.reduce((sum, r) => sum + (r.total ?? 0), 0), "Giáo viên (Ký tên)"], width));
  const totalRow = rows.length - 1;
  return {
    name: `${role === "ASSISTANT" ? "TG " : ""}Tháng ${month.slice(5, 7)}`,
    rows,
    merges: [wide(0, width - 1), wide(1, width - 1), wide(2, width - 1), { s: { r: totalRow, c: 0 }, e: { r: totalRow, c: 4 } }, { s: { r: totalRow, c: width - 2 }, e: { r: totalRow, c: width - 1 } }],
  };
}

/** Sheet order: Total, Tháng MM…, then (only when there are assistant periods) Total TG, TG Tháng MM…. Months without rows are skipped. */
export function teachingSheets(data: TeachingExport): SheetSpec[] {
  const months = (list: readonly TeachingMonthSheet[] | undefined, role: TeachingRole) =>
    [...(list ?? [])].filter((m) => m.rows?.length).sort((a, b) => (a.month ?? "").localeCompare(b.month ?? "")).map((m) => monthSheet(m, role));
  const assistant = data.assistantPeriods ?? [];
  return [
    totalSheet(data.mainPeriods ?? [], "MAIN"),
    ...months(data.mainMonths, "MAIN"),
    ...(assistant.length ? [totalSheet(assistant, "ASSISTANT"), ...months(data.assistantMonths, "ASSISTANT")] : []),
  ];
}

const argb = (hex: string) => `FF${hex.slice(1)}`;
const fill = (hex: string) => ({ type: "pattern", pattern: "solid", fgColor: { argb: argb(hex) } }) as const;
const edge = { style: "thin", color: { argb: argb(sheetStyle.line) } } as const;
const box = { top: edge, left: edge, bottom: edge, right: edge };
const font = { name: sheetStyle.fontName, size: 14 };

/** Looks of the sample: navy titles, slate header with filter buttons and frozen, bordered and banded rows. */
function styleTotal(ws: Worksheet, rowCount: number) {
  const lastData = rowCount - 2;
  ws.columns.forEach((column, i) => {
    // Excel widths are in characters, about 7px each.
    column.width = TOTAL_COLUMNS[i].width / 7;
  });
  for (let r = 1; r <= 3; r += 1) {
    const cell = ws.getCell(r, 1);
    cell.font = { ...font, bold: true, color: { argb: argb(sheetStyle.title) } };
    cell.alignment = { horizontal: "center", vertical: "middle" };
  }
  for (let r = HEAD_ROWS; r <= lastData; r += 1) {
    const head = r === HEAD_ROWS;
    // 30px rows, as the sample.
    ws.getRow(r).height = 22.5;
    TOTAL_COLUMNS.forEach((column, i) => {
      const cell = ws.getCell(r, i + 1);
      cell.font = head ? { ...font, bold: true, color: { argb: argb(sheetStyle.headText) } } : font;
      cell.alignment = { horizontal: head ? "center" : column.align, vertical: "middle" };
      cell.border = box;
      if (head) cell.fill = fill(sheetStyle.headBg);
      else if ((r - HEAD_ROWS) % 2 === 0) cell.fill = fill(sheetStyle.band);
    });
  }
  ws.getCell(rowCount, 1).font = { ...font, bold: true };
  ws.views = [{ state: "frozen", ySplit: HEAD_ROWS }];
  ws.autoFilter = `A${HEAD_ROWS}:M${Math.max(lastData, HEAD_ROWS)}`;
}

/** The workbook of the sheet specs. exceljs (the community `xlsx` cannot write styles or frozen rows) is loaded on click. */
export async function buildTeachingWorkbook(data: TeachingExport): Promise<Workbook> {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  for (const sheet of teachingSheets(data)) {
    const ws = workbook.addWorksheet(sheet.name);
    ws.addRows(sheet.rows.map((row) => row.map((value) => (value === "" ? null : value))));
    for (const { s, e } of sheet.merges) ws.mergeCells(s.r + 1, s.c + 1, e.r + 1, e.c + 1);
    if (sheet.total) styleTotal(ws, sheet.rows.length);
  }
  return workbook;
}

/** Builds the workbook in the browser and downloads it. */
export async function saveTeachingExcel(data: TeachingExport, year: number) {
  const buffer = await (await buildTeachingWorkbook(data)).xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `cong-tiet-day-${year}.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Fetches the year's JSON then downloads the workbook; any failure shows one toast. */
export async function exportTeachingExcel(fetchYear: () => Promise<TeachingExport>, year: number) {
  try {
    await saveTeachingExcel(await fetchYear(), year);
  } catch {
    toast.error("Không xuất được file Excel, thử lại.");
  }
}
