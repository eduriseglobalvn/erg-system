import type { DayStatus, LeaveKind, TimingExcuse } from "../api/timekeeping-types";

export type DayCodeTone = "success" | "warning" | "info" | "error" | "neutral";
export type DayCodeValue = "X" | "M" | "MĐ" | "½" | "P" | "Ô" | "CT" | "KC" | "KP" | "L" | "KL" | "";

/** Timesheet symbols (plan, "Ký hiệu bảng công"); mirrors the backend's TimesheetService.code so G04/A02 match the exported sheet. */
export const DAY_CODE: Record<DayStatus, { code: DayCodeValue; label: string; tone: DayCodeTone }> = {
  FULL: { code: "X", label: "Đủ công", tone: "success" },
  LATE_EARLY: { code: "M", label: "Muộn / về sớm", tone: "warning" },
  HALF: { code: "½", label: "Nửa công", tone: "warning" },
  LEAVE: { code: "P", label: "Nghỉ phép", tone: "info" },
  SICK: { code: "Ô", label: "Nghỉ ốm", tone: "info" },
  BUSINESS: { code: "CT", label: "Công tác", tone: "info" },
  MISSING_PUNCH: { code: "KC", label: "Thiếu chấm", tone: "error" },
  ABSENT_UNPAID: { code: "KC", label: "Vắng không lương", tone: "error" },
  HOLIDAY: { code: "L", label: "Ngày lễ", tone: "neutral" },
  UNPAID_OFF: { code: "KL", label: "Nghỉ công ty không lương", tone: "neutral" },
  OFF: { code: "", label: "Ngày nghỉ", tone: "neutral" },
};

/** A late / early day whose explanation is approved: not counted as late, so it gets its own symbol (backend: code M plus `excuse`). */
export const EXCUSED_CODE = "MĐ";
const EXCUSED_LABEL: Record<TimingExcuse, string> = {
  LATE: "Muộn, đã duyệt",
  EARLY: "Về sớm, đã duyệt",
  BOTH: "Muộn, về sớm, đã duyệt",
};
const excused = (excuse: TimingExcuse) => ({ code: EXCUSED_CODE, label: EXCUSED_LABEL[excuse], tone: "success" }) as const;

/** What an approved explanation covers, null while a late or early side is still open; same rule as the backend's `excuse`. */
export function timingExcuse(day: { lateMinutes?: number; earlyMinutes?: number; lateApproved?: boolean; earlyApproved?: boolean }): TimingExcuse | null {
  const late = (day.lateMinutes ?? 0) > 0;
  const early = (day.earlyMinutes ?? 0) > 0;
  if ((!late && !early) || (late && !day.lateApproved) || (early && !day.earlyApproved)) return null;
  return late && early ? "BOTH" : late ? "LATE" : "EARLY";
}

/** Unpaid leave is a LEAVE day whose kind is UNPAID: the sheet shows KP instead of P. */
export function dayCodeFor(status: DayStatus, leaveKind?: LeaveKind | null, excuse?: TimingExcuse | null) {
  if (status === "LATE_EARLY" && excuse) return excused(excuse);
  const base = DAY_CODE[status];
  return status === "LEAVE" && leaveKind === "UNPAID"
    ? { code: "KP" as const, label: "Nghỉ không lương", tone: "error" as const }
    : base;
}

const BY_CODE = new Map<string, { label: string; tone: DayCodeTone }>([
  ...Object.values(DAY_CODE).filter((entry) => entry.code).map((entry) => [entry.code, entry] as const).reverse(),
  ["KP", { label: "Nghỉ không lương", tone: "error" }],
  [EXCUSED_CODE, { label: "Muộn / về sớm, đã duyệt", tone: "success" }],
]);

/** Label and tone of a code string from the admin sheet (X, M, ½, P, Ô, CT, KC, KP, L); null for "" (no shift). KC reads "Thiếu chấm". */
export const codeMeta = (code: string | undefined, excuse?: TimingExcuse | null) =>
  code === "M" && excuse ? excused(excuse) : code ? BY_CODE.get(code) ?? null : null;

/** The symbol the admin sheet and its Excel file show for a cell. */
export const sheetCode = (cell: { code?: string; excuse?: TimingExcuse | null } | undefined): string =>
  cell?.code === "M" && cell.excuse ? EXCUSED_CODE : cell?.code ?? "";
