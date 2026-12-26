import type { Workbook, Worksheet } from "exceljs";
import { toast } from "sonner";

import { formatDateVi, todayInput } from "@/domain/formatters/format-date";
import { teachingSheetTokens as sheetStyle } from "@/themes/teaching-sheet-tokens";
import { saveBlob } from "@/utils/save-blob";
import type { TeachingExport, TeachingMonthSheet, TeachingPeriodRow, TeachingRole } from "../../api/timekeeping-teaching-api";
import { teachingTitle } from "./teaching-copy";
import { monthRange, weekNotStarted } from "./teaching-model";
import { classList, sortPeriods, TOTAL_COLUMNS } from "./total-columns";

type Cell = string | number | { formula: string; result: number };
type Merge = { s: { r: number; c: number }; e: { r: number; c: number } };
export type SheetSpec = { name: string; rows: Cell[][]; merges: Merge[]; kind: "total" | "month" };

/** Rows above the data of a Total sheet: two company lines, the title, a blank row and the header. */
const HEAD_ROWS = 5;
const MONTH_COLUMNS = ["Stt", "Trường liên kết", "Họ và tên giáo viên", "Môn dạy", "Lớp dạy"];
/** Widths of the sample's month tabs. */
const MONTH_WIDTHS = [8.7, 24.3, 24.8, 15.3, 30.4];
const WEEK_WIDTH = 8.7;
const END_WIDTHS = [12.8, 8.8];
/** Two header rows start on row 6. */
const MONTH_HEAD = 6;
const MONTH_ROW_HEIGHT = 20.25;
const MAX_ROW_HEIGHT = 409;

/** Column widths are counted in the file's default font: the sample's is Calibri 14, exceljs writes Calibri 11, so its numbers need 4/3 to look the same. */
const WIDTH_SCALE = 4 / 3;
const columnWidth = (sample: number) => Math.round(sample * WIDTH_SCALE * 10) / 10;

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
  ];
  // The sample centres the company lines over A:F and the title over A:L.
  const merges: Merge[] = [wide(0, 5), wide(1, 5), wide(2, width - 2)];
  return { name: role === "ASSISTANT" ? "Total TG" : "Total", rows, merges, kind: "total" };
}

/** Excel column letter of a 0-based index; a month sheet never passes Z. */
const letter = (index: number) => String.fromCharCode(65 + index);

/** «Tháng MM» / «TG Tháng MM», laid out as the sample: titles, a two-row header, one column per week and the signature. */
export function monthSheet(sheet: TeachingMonthSheet, role: TeachingRole, today: string): SheetSpec {
  const month = sheet.month ?? "";
  const weeks = sheet.weeks ?? [];
  const items = sheet.rows ?? [];
  const width = MONTH_COLUMNS.length + weeks.length + END_WIDTHS.length;
  const range = monthRange(month);
  const firstWeek = MONTH_COLUMNS.length;
  const sum = firstWeek + weeks.length;
  const rows: Cell[][] = [
    pad(["CTY TNHH EDURISE GLOBAL"], width),
    pad(["TRUNG TÂM TIN HỌC ERG"], width),
    pad([teachingTitle("month", role)], width),
    pad([`(Từ ngày ${formatDateVi(range.from)} đến ${formatDateVi(range.to)})`], width),
    pad([], width),
    pad([...MONTH_COLUMNS, `Tháng ${month.slice(5, 7)}`, ...weeks.slice(1).map(() => ""), "Tổng số tiết", "Ghi chú"], width),
    pad([...MONTH_COLUMNS.map(() => ""), ...weeks.map((w) => w.label ?? "")], width),
  ];
  items.forEach((r, i) => {
    const row = rows.length + 1;
    rows.push([
      i + 1,
      safeText(r.schoolName),
      safeText(r.teacherName),
      safeText(r.subjectName),
      safeText(classList(r.classNames)),
      // A week that has not begun stays empty; a past week without periods says 0.
      ...weeks.map((week, w) => r.weekTotals?.[w] || (weekNotStarted(week, today) ? "" : 0)),
      { formula: `SUM(${letter(firstWeek)}${row}:${letter(sum - 1)}${row})`, result: r.total ?? 0 },
      safeText(r.note ?? r.confirmation?.issueNote),
    ]);
  });
  rows.push(pad([], width));
  const sign = width - 3;
  const signer = role === "ASSISTANT" ? "Trợ giảng thỉnh giảng" : "Giáo viên thỉnh giảng";
  rows.push(pad([...pad([], sign), signer], width), pad([...pad([], sign), "(Ký tên)"], width));
  const top = MONTH_HEAD - 1;
  const tall = (c: number): Merge => ({ s: { r: top, c }, e: { r: top + 1, c } });
  const across = (r: number, c: number, last: number): Merge => ({ s: { r, c }, e: { r, c: last } });
  return {
    name: `${role === "ASSISTANT" ? "TG " : ""}Tháng ${month.slice(5, 7)}`,
    rows,
    merges: [
      wide(0, 2),
      wide(1, 2),
      wide(2, width - 1),
      wide(3, width - 1),
      ...MONTH_COLUMNS.map((_, c) => tall(c)),
      across(top, firstWeek, sum - 1),
      tall(sum),
      tall(sum + 1),
      across(rows.length - 2, sign, width - 1),
      across(rows.length - 1, sign, width - 1),
    ],
    kind: "month",
  };
}

/** Sheet order: Total, Tháng MM…, then (only when there are assistant periods) Total TG, TG Tháng MM…. Months without rows are skipped. */
export function teachingSheets(data: TeachingExport, today: string): SheetSpec[] {
  const months = (list: readonly TeachingMonthSheet[] | undefined, role: TeachingRole) =>
    [...(list ?? [])].filter((m) => m.rows?.length).sort((a, b) => (a.month ?? "").localeCompare(b.month ?? "")).map((m) => monthSheet(m, role, today));
  const assistant = data.assistantPeriods ?? [];
  return [
    totalSheet(data.mainPeriods ?? [], "MAIN"),
    ...months(data.mainMonths, "MAIN"),
    ...(assistant.length ? [totalSheet(assistant, "ASSISTANT"), ...months(data.assistantMonths, "ASSISTANT")] : []),
  ];
}

const argb = (hex: string) => `FF${hex.slice(1)}`;
const fill = (hex: string) => ({ type: "pattern", pattern: "solid", fgColor: { argb: argb(hex) } }) as const;
const boxOf = (hex: string) => {
  const edge = { style: "thin", color: { argb: argb(hex) } } as const;
  return { top: edge, left: edge, bottom: edge, right: edge };
};
const box = boxOf(sheetStyle.line);
// The sample's header cells have no border of their own: its table style draws them in the header slate.
const headBox = boxOf(sheetStyle.headBg);
const font = { name: sheetStyle.fontName, size: 14 };
const bigFont = { ...font, size: 16, bold: true };

/** Looks of the sample: navy titles, slate header with filter buttons and frozen, bordered and banded rows, no gridlines. */
function styleTotal(ws: Worksheet, rowCount: number) {
  ws.columns.forEach((column, i) => {
    column.width = columnWidth(TOTAL_COLUMNS[i].excelWidth);
  });
  // 27px title rows, as the sample.
  for (let r = 1; r < HEAD_ROWS; r += 1) ws.getRow(r).height = 20.25;
  for (let r = 1; r <= 3; r += 1) {
    const cell = ws.getCell(r, 1);
    cell.font = { ...bigFont, color: { argb: argb(sheetStyle.title) } };
    cell.alignment = { horizontal: "center", vertical: "middle" };
  }
  for (let r = HEAD_ROWS; r <= rowCount; r += 1) {
    const head = r === HEAD_ROWS;
    // 30px rows, as the sample.
    ws.getRow(r).height = 22.5;
    TOTAL_COLUMNS.forEach((column, i) => {
      const cell = ws.getCell(r, i + 1);
      cell.font = head ? { ...bigFont, color: { argb: argb(sheetStyle.headText) } } : font;
      cell.alignment = { horizontal: head ? "center" : column.align, vertical: "middle" };
      cell.border = head ? headBox : box;
      if (head) cell.fill = fill(sheetStyle.headBg);
      else if ((r - HEAD_ROWS) % 2 === 0) cell.fill = fill(sheetStyle.band);
    });
  }
  ws.views = [{ state: "frozen", ySplit: HEAD_ROWS, showGridLines: false }];
  ws.autoFilter = `A${HEAD_ROWS}:M${rowCount}`;
}

/** Looks of the sample's month tabs: navy titles, plain bordered table, signature below, one A4 landscape page wide. */
function styleMonth(ws: Worksheet, rows: readonly Cell[][]) {
  const width = rows[0].length;
  const weekCount = width - MONTH_COLUMNS.length - END_WIDTHS.length;
  [...MONTH_WIDTHS, ...Array.from({ length: weekCount }, () => WEEK_WIDTH), ...END_WIDTHS].forEach((w, i) => {
    ws.getColumn(i + 1).width = columnWidth(w);
  });
  const center = { horizontal: "center", vertical: "middle" } as const;
  const navy = { argb: argb(sheetStyle.title) };
  // Rows of the data: after the two header rows, before the blank row and the two signature rows.
  const lastData = rows.length - 3;
  // As the sample, the rows of a tab share one height: that of its longest class list.
  const classLines = Math.max(1, ...rows.slice(MONTH_HEAD + 1, lastData).map((row) => Math.ceil(String(row[MONTH_COLUMNS.length - 1]).length / 30)));
  for (let r = 1; r <= rows.length; r += 1) {
    ws.getRow(r).height = MONTH_ROW_HEIGHT;
    for (let c = 1; c <= width; c += 1) {
      const cell = ws.getCell(r, c);
      if (r <= 3) Object.assign(cell, { font: { ...bigFont, color: navy }, alignment: center });
      else if (r === 4) Object.assign(cell, { font: { ...font, size: 12, italic: true, color: navy }, alignment: center });
      else if (r >= MONTH_HEAD && r <= MONTH_HEAD + 1) {
        Object.assign(cell, { font: { ...font, bold: true }, alignment: { ...center, wrapText: true }, border: box });
        // Week labels are text («07-11» is not a date). Merged cells share their style, so only the week columns.
        if (r === MONTH_HEAD + 1 && c > MONTH_COLUMNS.length && c <= MONTH_COLUMNS.length + weekCount) cell.numFmt = "@";
      } else if (r > MONTH_HEAD + 1 && r <= lastData) {
        const text = (c > 1 && c <= MONTH_COLUMNS.length) || c === width;
        Object.assign(cell, { font: { ...font, size: 13 }, alignment: { horizontal: text ? "left" : "center", vertical: "middle", wrapText: c === MONTH_COLUMNS.length || c === width }, border: box });
      } else if (r === rows.length - 1) Object.assign(cell, { font: { ...font, size: 16 }, alignment: center });
      else if (r === rows.length) Object.assign(cell, { font: { ...font, size: 12, italic: true }, alignment: center });
    }
    if (r > MONTH_HEAD + 1 && r <= lastData) {
      // Excel does not grow a row for wrapped text written by a program: about 30 characters fit «Lớp dạy», 9 «Ghi chú». A row cannot pass 409.
      const lines = Math.max(classLines, Math.ceil(String(rows[r - 1][width - 1]).length / 9));
      ws.getRow(r).height = Math.min(MAX_ROW_HEIGHT, MONTH_ROW_HEIGHT * lines);
    }
  }
  ws.views = [{ state: "normal", showGridLines: false }];
  Object.assign(ws.pageSetup, { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0, footer: 0 } });
}

/** The workbook of the sheet specs. exceljs (the community `xlsx` cannot write styles or frozen rows) is loaded on click. */
export async function buildTeachingWorkbook(data: TeachingExport, today: string): Promise<Workbook> {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  for (const sheet of teachingSheets(data, today)) {
    const ws = workbook.addWorksheet(sheet.name);
    ws.addRows(sheet.rows.map((row) => row.map((value) => (value === "" ? null : value))));
    for (const { s, e } of sheet.merges) ws.mergeCells(s.r + 1, s.c + 1, e.r + 1, e.c + 1);
    if (sheet.kind === "total") styleTotal(ws, sheet.rows.length);
    else styleMonth(ws, sheet.rows);
  }
  return workbook;
}

/** Builds the workbook in the browser and downloads it. */
export async function saveTeachingExcel(data: TeachingExport, year: number) {
  const buffer = await (await buildTeachingWorkbook(data, todayInput())).xlsx.writeBuffer();
  saveBlob(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `cong-tiet-day-${year}.xlsx`);
}

/** Fetches the year's JSON then downloads the workbook; any failure shows one toast. */
export async function exportTeachingExcel(fetchYear: () => Promise<TeachingExport>, year: number) {
  try {
    await saveTeachingExcel(await fetchYear(), year);
  } catch {
    toast.error("Không xuất được file Excel, thử lại.");
  }
}
