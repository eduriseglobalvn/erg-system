import { toast } from "sonner";

import { timekeepingAdminApi } from "../api/timekeeping-admin-api";
import type { RecentPunch, Timesheet, TimesheetAll } from "../api/timekeeping-types";
import { unitsVi } from "../components/my-timesheet/timesheet-summary";
import { sheetCode } from "../model/day-codes";
import { punchPlace, PUNCH_STATUS, punchTimeText, verifyText } from "./punch-status";
import type { SchoolOption } from "./school-filter";

type Cell = string | number;

/** Spreadsheet apps run text starting with = + - @ as a formula. */
const safeText = (value: string | undefined): string => {
  const text = value ?? "";
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
};

/** "Công (chuẩn 22,5 công)"; just "Công" when unknown or when the schools differ. The column count stays the same. */
export const workHeader = (...standards: Array<number | undefined>) => {
  const [first] = standards;
  return first !== undefined && standards.every((units) => units === first) ? `Công (chuẩn ${unitsVi(first)} công)` : "Công";
};

const daysIn = (period: string) => {
  const [year, month] = period.split("-").map(Number);
  return new Date(year, month, 0).getDate();
};

/** Header + one row per person: name, team, a code per day ("" = day off), then the totals (numbers stay numbers). */
export function timesheetToRows(t: Timesheet): Cell[][] {
  const length = daysIn(t.period ?? "");
  const header: Cell[] = ["Nhân sự", "Tổ", ...Array.from({ length }, (_, i) => i + 1), workHeader(t.standardUnits), "Muộn", "Phép", "KP/KC", "Tiết dạy", "Phút trừ"];
  const rows = (t.rows ?? []).map((row): Cell[] => {
    const codes = new Map((row.days ?? []).map((day) => [day.d, sheetCode(day)]));
    return [
      safeText(row.name),
      safeText(row.team),
      ...Array.from({ length }, (_, i) => safeText(codes.get(i + 1))),
      row.work ?? 0,
      row.late ?? 0,
      row.leave ?? 0,
      row.kpKc ?? 0,
      row.periods ?? 0,
      row.deductMinutes ?? 0,
    ];
  });
  return [header, ...rows];
}

/** Merged sheet: a «Tổng» row per person, then one row per school for people of several schools. */
export function timesheetAllToRows(sheet: TimesheetAll): Cell[][] {
  const schoolName = new Map((sheet.schools ?? []).map((school) => [school.schoolId, school.name ?? ""]));
  const header: Cell[] = ["Nhân sự", "Mã NV", "Tổ", "Cơ sở", workHeader(...(sheet.schools ?? []).map((school) => school.standardUnits)), "Muộn", "Phép", "KP/KC", "Tiết dạy", "Trợ giảng", "Phút trừ"];
  const numbers = (row: NonNullable<TimesheetAll["rows"]>[number] | NonNullable<NonNullable<TimesheetAll["rows"]>[number]["schools"]>[number]): Cell[] =>
    [row.work ?? 0, row.late ?? 0, row.leave ?? 0, row.kpKc ?? 0, row.periods ?? 0, row.assistantPeriods ?? 0, row.deductMinutes ?? 0];
  const rows = (sheet.rows ?? []).flatMap((row): Cell[][] => {
    const person = [safeText(row.name), safeText(row.employeeCode), safeText(row.team)];
    const parts = row.schools ?? [];
    const nameOf = (id?: string) => safeText(schoolName.get(id) || id);
    if (parts.length <= 1) return [[...person, nameOf(parts[0]?.schoolId), ...numbers(row)]];
    return [[...person, "Tổng", ...numbers(row)], ...parts.map((part) => [...person, nameOf(part.schoolId), ...numbers(part)])];
  });
  return [header, ...rows];
}

export function todayPunchRows(punches: readonly RecentPunch[], schools: readonly SchoolOption[] = []): Cell[][] {
  return [
    ["Nhân sự", "Cơ sở", "Giờ", "Cách chấm", "Trạng thái"],
    ...punches.map((p): Cell[] => [safeText(p.userName), safeText(punchPlace(p, schools)), punchTimeText(p), verifyText(p), PUNCH_STATUS[p.status ?? "VALID"].label]),
  ];
}

async function save(rows: Cell[][], sheetName: string, fileName: string) {
  try {
    const XLSX = await import("xlsx");
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, sheetName);
    XLSX.writeFile(workbook, fileName);
  } catch {
    toast.error("Không xuất được file Excel, thử lại.");
  }
}

const EXPORT_PAGE = 200; // backend cap per page

/** Payroll sheet: the whole school (ignores the search and team filters), fetched page by page. */
export async function exportTimesheet(schoolId: string, period: string) {
  try {
    const first = await timekeepingAdminApi.timesheet({ schoolId, period, page: 0, size: EXPORT_PAGE });
    const rows = [...(first.rows ?? [])];
    for (let page = 1; rows.length < (first.total ?? 0) && page < 100; page += 1) {
      const next = await timekeepingAdminApi.timesheet({ schoolId, period, page, size: EXPORT_PAGE });
      if (!next.rows?.length) break;
      rows.push(...next.rows);
    }
    if (rows.length < (first.total ?? 0)) toast.warning(`Chỉ xuất được ${rows.length}/${first.total} nhân sự do vượt giới hạn trang, hãy kiểm tra file trước khi dùng tính lương.`);
    await save(timesheetToRows({ ...first, rows }), "Bảng công", `bang-cong-${period}.xlsx`);
  } catch {
    toast.error("Không xuất được file Excel, thử lại.");
  }
}

/** The merged sheet of every school the caller may read (ignores the search and team filters); for viewing, not payroll. */
export async function exportTimesheetAll(period: string) {
  try {
    await save(timesheetAllToRows(await timekeepingAdminApi.timesheetAll({ period })), "Bảng công gộp", `bang-cong-gop-${period}.xlsx`);
  } catch {
    toast.error("Không xuất được file Excel, thử lại.");
  }
}

export const exportTodayPunches = (punches: readonly RecentPunch[], date: string, schools: readonly SchoolOption[]) =>
  save(todayPunchRows(punches, schools), "Chấm công", `cham-cong-${date}.xlsx`);
