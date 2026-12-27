import { formatDateVi } from "@/domain/formatters/format-date";
import type { TeacherType } from "@/features/employee-management/types/employee-management";
import type { TeachingExport, TeachingMonthSheet, TeachingPeriodRow, TeachingRole } from "../../api/timekeeping-teaching-api";
import { teachingSigner, teachingTitle } from "./teaching-copy";
import { monthRange, weekNotStarted } from "./teaching-model";
import { classList, sortPeriods, TOTAL_COLUMNS } from "./total-columns";

/** What goes into each tab of the teaching workbook; `teaching-excel-style` paints it. */
export type Cell = string | number | { formula: string; result: number };
type Merge = { s: { r: number; c: number }; e: { r: number; c: number } };
export type SheetSpec = { name: string; rows: Cell[][]; merges: Merge[]; kind: "total" | "month" };

/** Rows above the data of a Total sheet: two company lines, the title, a blank row and the header. */
export const HEAD_ROWS = 5;
export const MONTH_COLUMNS = ["Stt", "Trường liên kết", "Họ và tên giáo viên", "Môn dạy", "Lớp dạy"];
export const END_COLUMNS = ["Tổng số tiết", "Ghi chú"];
/** Two header rows start on row 6. */
export const MONTH_HEAD = 6;
/** Spreadsheet apps run text starting with = + - @ as a formula. */
const safeText = (value: string | undefined): string => {
  const text = value ?? "";
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
};

const pad = (row: Cell[], length: number): Cell[] => [...row, ...Array.from({ length: Math.max(0, length - row.length) }, () => "")];
const across = (r: number, c: number, last: number): Merge => ({ s: { r, c }, e: { r, c: last } });

/** «Total» / «Total Trợ giảng», laid out as the sample: titles, header on row 5, one full row per period (no merged days, so filters work: BUG-117). */
function totalSheet(periods: readonly TeachingPeriodRow[], role: TeachingRole, type?: TeacherType): SheetSpec {
  const width = TOTAL_COLUMNS.length;
  const rows: Cell[][] = [
    pad(["CTY TNHH EDURISE GLOBAL"], width),
    pad(["TRUNG TÂM TIN HỌC ERG"], width),
    pad([teachingTitle("total", role, type)], width),
    pad([], width),
    TOTAL_COLUMNS.map((c) => c.label),
    ...sortPeriods(periods).map((row) => TOTAL_COLUMNS.map((c) => {
      const value = c.value(row);
      return typeof value === "number" ? value : safeText(value);
    })),
  ];
  // The sample centres the company lines over A:F and the title over A:L.
  const merges: Merge[] = [across(0, 0, 5), across(1, 0, 5), across(2, 0, width - 2)];
  return { name: role === "ASSISTANT" ? "Total Trợ giảng" : "Total", rows, merges, kind: "total" };
}

/** Excel column letter of a 0-based index; a month sheet never passes Z. */
export const letter = (index: number) => String.fromCharCode(65 + index);

/** «Tháng MM» / «Trợ giảng Tháng MM», laid out as the sample: titles, a two-row header, one column per week and the signature. */
function monthSheet(sheet: TeachingMonthSheet, role: TeachingRole, today: string, type?: TeacherType): SheetSpec {
  const month = sheet.month ?? "";
  const weeks = sheet.weeks ?? [];
  const items = sheet.rows ?? [];
  const width = MONTH_COLUMNS.length + weeks.length + END_COLUMNS.length;
  const range = monthRange(month);
  const firstWeek = MONTH_COLUMNS.length;
  const sum = firstWeek + weeks.length;
  const rows: Cell[][] = [
    pad(["CTY TNHH EDURISE GLOBAL"], width),
    pad(["TRUNG TÂM TIN HỌC ERG"], width),
    pad([teachingTitle("month", role, type)], width),
    pad([`(Từ ngày ${formatDateVi(range.from)} đến ${formatDateVi(range.to)})`], width),
    pad([], width),
    pad([...MONTH_COLUMNS, `Tháng ${month.slice(5, 7)}`, ...weeks.slice(1).map(() => ""), ...END_COLUMNS], width),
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
  const signer = teachingSigner(role, type);
  rows.push(pad([...pad([], sign), signer], width), pad([...pad([], sign), "(Ký tên)"], width));
  const top = MONTH_HEAD - 1;
  const tall = (c: number): Merge => ({ s: { r: top, c }, e: { r: top + 1, c } });
  return {
    name: `${role === "ASSISTANT" ? "Trợ giảng " : ""}Tháng ${month.slice(5, 7)}`,
    rows,
    merges: [
      across(0, 0, 2),
      across(1, 0, 2),
      across(2, 0, width - 1),
      across(3, 0, width - 1),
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

/** Sheet order: Total, Tháng MM…, Total Trợ giảng, Trợ giảng Tháng MM…. Months without rows are skipped, as is «Total Trợ giảng» without periods and an empty «Total» when the assistant one has them. */
export function teachingSheets(data: TeachingExport, today: string, type?: TeacherType): SheetSpec[] {
  const months = (list: readonly TeachingMonthSheet[] | undefined, role: TeachingRole) =>
    [...(list ?? [])].filter((m) => m.rows?.length).sort((a, b) => (a.month ?? "").localeCompare(b.month ?? "")).map((m) => monthSheet(m, role, today, type));
  const assistant = data.assistantPeriods ?? [];
  const main = data.mainPeriods ?? [];
  // A closed month comes from the stored snapshot, so it can outlive its periods.
  const hasAssistantMonths = assistant.length > 0 || (data.assistantMonths ?? []).some((m) => m.status === "CLOSED" && m.rows?.length);
  return [
    ...(main.length || !assistant.length ? [totalSheet(main, "MAIN", type)] : []),
    ...months(data.mainMonths, "MAIN"),
    ...(assistant.length ? [totalSheet(assistant, "ASSISTANT", type)] : []),
    ...(hasAssistantMonths ? months(data.assistantMonths, "ASSISTANT") : []),
  ];
}
