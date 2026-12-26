import type { Workbook } from "exceljs";
import { toast } from "sonner";

import { todayInput } from "@/domain/formatters/format-date";
import { saveBlob } from "@/utils/save-blob";
import type { TeachingExport } from "../../api/timekeeping-teaching-api";
import { teachingSheets } from "./teaching-excel-sheets";
import { styleMonth, styleTotal } from "./teaching-excel-style";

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
async function saveTeachingExcel(data: TeachingExport, year: number) {
  const buffer = await (await buildTeachingWorkbook(data, todayInput())).xlsx.writeBuffer();
  saveBlob(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `cong-tiet-day-${year}.xlsx`);
}

/** Fetches the year's JSON then downloads the workbook; any failure shows one toast. */
export async function exportTeachingExcel(fetchYear: () => Promise<TeachingExport>, year: number) {
  try {
    // exceljs is loaded while the year is fetched, not after it.
    const [data] = await Promise.all([fetchYear(), import("exceljs")]);
    await saveTeachingExcel(data, year);
  } catch {
    toast.error("Không xuất được file Excel, thử lại.");
  }
}
