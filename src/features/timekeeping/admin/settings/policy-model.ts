import type { CompanyPolicy, CompanySettingsCommand, ShiftConfig } from "../../api/timekeeping-types";
import { hhmm, minutesToTime, timeToMinutes } from "../../components/punch/punch-format";

export type PolicyNumberKey =
  | "lateToleranceMin" | "lateBlockMin" | "explanationsPerMonth" | "explanationWindowDays" | "annualLeaveDays" | "seniorityStepYears" | "lockDayOfMonth"
  | "inOpensBeforeMin";
type PolicyNumber = { key: PolicyNumberKey; label: string; unit: string; min: number; max: number };

/** Ranges mirror TimekeepingConfigService.saveCompanySettings. The reminder minutes wait for the job that sends them; unsent, the server keeps them. */
export const OPENS_BEFORE: PolicyNumber = { key: "inOpensBeforeMin", label: "Mở chấm vào trước giờ vào ca", unit: "phút", min: 0, max: 720 };
export const POLICY_NUMBERS: ReadonlyArray<PolicyNumber> = [
  { key: "lateToleranceMin", label: "Dung sai đi muộn", unit: "phút", min: 0, max: 60 },
  { key: "lateBlockMin", label: "Block trừ muộn", unit: "phút", min: 1, max: 120 },
  { key: "explanationsPerMonth", label: "Giải trình tối đa mỗi tháng", unit: "lần", min: 0, max: 31 },
  { key: "explanationWindowDays", label: "Hạn gửi giải trình", unit: "ngày", min: 1, max: 31 },
  { key: "annualLeaveDays", label: "Phép năm", unit: "ngày", min: 0, max: 60 },
  { key: "seniorityStepYears", label: "Thêm 1 ngày phép mỗi", unit: "năm thâm niên", min: 1, max: 20 },
  { key: "lockDayOfMonth", label: "Ngày chốt công hằng tháng", unit: "", min: 1, max: 28 },
];
const ALL_NUMBERS = [OPENS_BEFORE, ...POLICY_NUMBERS];

/** Numbers are NaN while their input is empty, so the field can be cleared and shows its error. */
export type PolicyForm = Record<PolicyNumberKey, number> & { outClosesAt: string };

export function policyToForm(p: CompanyPolicy): PolicyForm {
  const form = { outClosesAt: minutesToTime(p.outClosesAtMin ?? 1440) } as PolicyForm;
  for (const { key } of ALL_NUMBERS) form[key] = p[key] ?? Number.NaN;
  return form;
}

/** `updatedAt` of the version the form was filled from: the server answers 409 STALE_SETTINGS if it moved on. */
export function formToCompanyCommand({ outClosesAt, ...numbers }: PolicyForm, updatedAt: string | undefined): CompanySettingsCommand {
  return { ...numbers, outClosesAtMin: timeToMinutes(outClosesAt), expectedUpdatedAt: updatedAt };
}

export type PolicyErrors = Partial<Record<PolicyNumberKey | "outClosesAt", string>>;

export function validatePolicy(f: PolicyForm, shifts: readonly ShiftConfig[]): PolicyErrors {
  const errors: PolicyErrors = {};
  for (const { key, label, min, max } of ALL_NUMBERS) {
    if (!Number.isInteger(f[key]) || f[key] < min || f[key] > max) errors[key] = `${label} phải từ ${min} đến ${max}`;
  }
  const closes = timeToMinutes(f.outClosesAt);
  const late = shifts.find((shift) => shift.active && timeToMinutes(hhmm(shift.endTime)) >= closes);
  if (!(closes >= 1)) errors.outClosesAt = "Nhập giờ dạng HH:mm, muộn nhất 24:00";
  else if (late) errors.outClosesAt = `Giờ đóng chấm ra phải sau giờ tan của "${late.name}"`;
  return errors;
}

/** The clock times the window settings give one shift. */
export function shiftTimes(shift: ShiftConfig, f: PolicyForm) {
  const start = timeToMinutes(hhmm(shift.startTime));
  const at = (minutes: number) => (Number.isFinite(minutes) ? minutesToTime(minutes) : "—");
  return {
    inOpens: at(start - f.inOpensBeforeMin),
    outCloses: at(timeToMinutes(f.outClosesAt)),
  };
}
