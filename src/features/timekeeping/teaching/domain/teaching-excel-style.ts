import type { Worksheet } from "exceljs";

import { teachingSheetTokens as sheetStyle } from "@/themes/teaching-sheet-tokens";
import { type Cell, HEAD_ROWS, letter, MONTH_COLUMNS, MONTH_HEAD } from "./teaching-excel-sheets";
import { TOTAL_COLUMNS } from "./total-columns";

/** Widths of the sample's month tabs. */
const MONTH_WIDTHS = [8.7, 24.3, 24.8, 15.3, 30.4];
const WEEK_WIDTH = 8.7;
const END_WIDTHS = [12.8, 8.8];
const MONTH_ROW_HEIGHT = 20.25;
const MAX_ROW_HEIGHT = 409;
// Characters of one line in «Lớp dạy» and «Ghi chú».
const CLASS_CHARS = Math.round(MONTH_WIDTHS[4]);
const NOTE_CHARS = Math.round(END_WIDTHS[1]);

/** Column widths are counted in the file's default font: the sample's is Calibri 14, exceljs writes Calibri 11, so its numbers need 4/3 to look the same. */
const WIDTH_SCALE = 4 / 3;
const columnWidth = (sample: number) => Math.round(sample * WIDTH_SCALE * 10) / 10;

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
export function styleTotal(ws: Worksheet, rowCount: number) {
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
  ws.autoFilter = `A${HEAD_ROWS}:${letter(TOTAL_COLUMNS.length - 1)}${rowCount}`;
}

/** Looks of the sample's month tabs: navy titles, plain bordered table, signature below, one A4 landscape page wide. */
export function styleMonth(ws: Worksheet, rows: readonly Cell[][]) {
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
  const classLines = Math.max(1, ...rows.slice(MONTH_HEAD + 1, lastData).map((row) => Math.ceil(String(row[MONTH_COLUMNS.length - 1]).length / CLASS_CHARS)));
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
      // Excel does not grow a row for wrapped text written by a program: about one character fits per unit of the sample width. A row cannot pass 409.
      const lines = Math.max(classLines, Math.ceil(String(rows[r - 1][width - 1]).length / NOTE_CHARS));
      ws.getRow(r).height = Math.min(MAX_ROW_HEIGHT, MONTH_ROW_HEIGHT * lines);
    }
  }
  ws.views = [{ state: "normal", showGridLines: false }];
  Object.assign(ws.pageSetup, { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0, footer: 0 } });
}
