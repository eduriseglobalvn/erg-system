import type { Workbook } from "exceljs";
import { toast } from "sonner";

import { todayInput } from "@/domain/formatters/format-date";
import type { TeacherType } from "@/features/employee-management/types/employee-management";
import { saveBlob } from "@/utils/save-blob";
import type { TeachingExport, TeachingMonthSheet } from "../../api/timekeeping-teaching-api";
import { teachingSheets } from "./teaching-excel-sheets";
import { styleMonth, styleTotal } from "./teaching-excel-style";

/** The workbook of the sheet specs. exceljs (the community `xlsx` cannot write styles or frozen rows) is loaded on click. */
export async function buildTeachingWorkbook(data: TeachingExport, today: string, type?: TeacherType): Promise<Workbook> {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  for (const sheet of teachingSheets(data, today, type)) {
    const ws = workbook.addWorksheet(sheet.name);
    ws.addRows(sheet.rows.map((row) => row.map((value) => (value === "" ? null : value))));
    for (const { s, e } of sheet.merges) ws.mergeCells(s.r + 1, s.c + 1, e.r + 1, e.c + 1);
    if (sheet.kind === "total") styleTotal(ws, sheet.rows.length);
    else styleMonth(ws, sheet.rows);
  }
  return workbook;
}

/** The year narrowed to the chosen people, in periods and month rows of both roles; nobody chosen keeps everyone. */
export function filterTeachers(data: TeachingExport, teacherIds: readonly string[]): TeachingExport {
  if (!teacherIds.length) return data;
  const chosen = (row: { teacherId?: string }) => teacherIds.includes(row.teacherId ?? "");
  const months = (list: readonly TeachingMonthSheet[] | undefined) => list?.map((m) => ({ ...m, rows: m.rows?.filter(chosen) }));
  return { ...data, mainPeriods: data.mainPeriods?.filter(chosen), assistantPeriods: data.assistantPeriods?.filter(chosen), mainMonths: months(data.mainMonths), assistantMonths: months(data.assistantMonths) };
}

const FILE_TYPE: Record<TeacherType, string> = { REGULAR: "gv-chinh-thuc", VISITING: "gv-thinh-giang" };
const slug = (name: string) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** `names` are the chosen people: one names the file after them, several add their count. */
export function teachingFileName(year: number, type: TeacherType | undefined, names: readonly string[]): string {
  const group = type ? FILE_TYPE[type] : "tat-ca-gv";
  const who = names.length === 1 ? slug(names[0]) : names.length ? `${type ? `${FILE_TYPE[type]}-` : ""}${names.length}-gv` : group;
  return `cong-tiet-day-${who}-${year}.xlsx`;
}

type ExportChoice = { year: number; type?: TeacherType; teachers: readonly { value: string; label: string }[] };

/** Fetches the year's JSON then downloads the workbook; nothing left to write is «empty», any failure shows one toast. */
export async function exportTeachingExcel(fetchYear: () => Promise<TeachingExport>, { year, type, teachers }: ExportChoice): Promise<"saved" | "empty" | "failed"> {
  try {
    // exceljs is loaded while the year is fetched, not after it.
    const [fetched] = await Promise.all([fetchYear(), import("exceljs")]);
    const data = filterTeachers(fetched, teachers.map((t) => t.value));
    // A closed month comes from the stored snapshot: it can have rows when no period is left.
    const months = [...(data.mainMonths ?? []), ...(data.assistantMonths ?? [])];
    if (!data.mainPeriods?.length && !data.assistantPeriods?.length && !months.some((m) => m.rows?.length)) return "empty";
    const buffer = await (await buildTeachingWorkbook(data, todayInput(), type)).xlsx.writeBuffer();
    saveBlob(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), teachingFileName(year, type, teachers.map((t) => t.label)));
    return "saved";
  } catch {
    toast.error("Không xuất được file Excel, thử lại.");
    return "failed";
  }
}
