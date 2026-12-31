import type { CompanyPolicy, CompanySettingsCommand, ShiftConfig } from "../../api/timekeeping-types";
import { hhmm, minutesToTime, timeToMinutes } from "../../components/punch/punch-format";

export type PolicyNumberKey =
  | "lateToleranceMin" | "lateBlockMin" | "explanationsPerMonth" | "explanationWindowDays" | "annualLeaveDays" | "seniorityStepYears" | "lockDayOfMonth"
  | "inOpensBeforeMin" | "inRemindAfterStartMin" | "outRemindAfterEndMin"
  | "schoolInOpensBeforeMin" | "schoolInRemindBeforeMin" | "schoolOutClosesAfterMin";
type PolicyNumber = { key: PolicyNumberKey; label: string; unit: string; min: number; max: number };

/** Ranges and reminder rules mirror CompanySettingsService.save on the server. */
export const OPENS_BEFORE: PolicyNumber = { key: "inOpensBeforeMin", label: "Mở chấm vào trước giờ vào ca", unit: "phút", min: 0, max: 720 };
export const REMINDERS: ReadonlyArray<PolicyNumber> = [
  { key: "inRemindAfterStartMin", label: "Nhắc chấm vào sau giờ vào ca", unit: "phút", min: 0, max: 720 },
  { key: "outRemindAfterEndMin", label: "Nhắc chấm ra sau giờ tan ca", unit: "phút", min: 0, max: 720 },
];
export const POLICY_NUMBERS: ReadonlyArray<PolicyNumber> = [
  { key: "lateToleranceMin", label: "Dung sai đi muộn", unit: "phút", min: 0, max: 60 },
  { key: "lateBlockMin", label: "Block trừ muộn", unit: "phút", min: 1, max: 120 },
  { key: "explanationsPerMonth", label: "Giải trình tối đa mỗi tháng", unit: "lần", min: 0, max: 31 },
  { key: "explanationWindowDays", label: "Hạn gửi giải trình", unit: "ngày", min: 1, max: 31 },
  { key: "annualLeaveDays", label: "Phép năm", unit: "ngày", min: 0, max: 60 },
  { key: "seniorityStepYears", label: "Thêm 1 ngày phép mỗi", unit: "năm thâm niên", min: 1, max: 20 },
  { key: "lockDayOfMonth", label: "Ngày chốt công hằng tháng", unit: "", min: 1, max: 28 },
];
/** The punch at school runs on its own times, apart from the day punch. */
export const SCHOOL_NUMBERS: ReadonlyArray<PolicyNumber> = [
  { key: "schoolInOpensBeforeMin", label: "Mở chấm vào trước tiết đầu", unit: "phút", min: 5, max: 240 },
  { key: "schoolInRemindBeforeMin", label: "Nhắc chấm vào trước tiết đầu", unit: "phút", min: 0, max: 240 },
  { key: "schoolOutClosesAfterMin", label: "Đóng chấm ra sau tiết cuối", unit: "phút", min: 5, max: 240 },
];
const ALL_NUMBERS = [OPENS_BEFORE, ...REMINDERS, ...POLICY_NUMBERS];

/** Numbers are NaN while their input is empty, so the field can be cleared and shows its error. */
export type PolicyForm = Record<PolicyNumberKey, number> & { outClosesAt: string };

export function policyToForm(p: CompanyPolicy): PolicyForm {
  const form = { outClosesAt: minutesToTime(p.outClosesAtMin ?? 1440) } as PolicyForm;
  for (const { key } of ALL_NUMBERS) form[key] = p[key] ?? Number.NaN;
  // An older server has no school times: their keys stay out of the form, so nothing shows, checks or sends them.
  if (p.schoolInOpensBeforeMin != null) for (const { key } of SCHOOL_NUMBERS) form[key] = p[key] ?? Number.NaN;
  return form;
}

/** `updatedAt` of the version the form was filled from: the server answers 409 STALE_SETTINGS if it moved on. */
export function formToCompanyCommand(form: PolicyForm, updatedAt: string | undefined, saved?: PolicyForm): CompanySettingsCommand {
  const { outClosesAt, inRemindAfterStartMin, outRemindAfterEndMin, ...numbers } = form;
  const check = remindersToCheck(form, saved);
  // The server checks only the reminders it is sent, and keeps the saved value of the others.
  return {
    ...numbers,
    ...(check.in && { inRemindAfterStartMin }),
    ...(check.out && { outRemindAfterEndMin }),
    outClosesAtMin: timeToMinutes(outClosesAt),
    expectedUpdatedAt: updatedAt,
  };
}

/** A saved reminder that nothing touched must not block the other fields. */
function remindersToCheck(f: PolicyForm, saved?: PolicyForm) {
  return {
    in: !saved || f.inRemindAfterStartMin !== saved.inRemindAfterStartMin,
    out: !saved || f.outRemindAfterEndMin !== saved.outRemindAfterEndMin || f.outClosesAt !== saved.outClosesAt,
  };
}

export type PolicyErrors = Partial<Record<PolicyNumberKey | "outClosesAt", string>>;

export function validatePolicy(f: PolicyForm, shifts: readonly ShiftConfig[], saved?: PolicyForm): PolicyErrors {
  const check = remindersToCheck(f, saved);
  const errors: PolicyErrors = {};
  const school = "schoolInOpensBeforeMin" in f ? SCHOOL_NUMBERS : [];
  for (const { key, label, min, max } of [...ALL_NUMBERS, ...school]) {
    if (!Number.isInteger(f[key]) || f[key] < min || f[key] > max) errors[key] = `${label} phải từ ${min} đến ${max}`;
  }
  if (f.schoolInRemindBeforeMin > f.schoolInOpensBeforeMin) errors.schoolInRemindBeforeMin ??= "Nhắc chấm vào không được sớm hơn giờ mở chấm vào";
  const closes = timeToMinutes(f.outClosesAt);
  const active = shifts.filter((shift) => shift.active);
  const endOf = (shift: ShiftConfig) => timeToMinutes(hhmm(shift.endTime));
  const late = active.find((shift) => endOf(shift) >= closes);
  if (!(closes >= 1)) errors.outClosesAt = "Nhập giờ dạng HH:mm, muộn nhất 24:00";
  else if (late) errors.outClosesAt = `Giờ đóng chấm ra phải sau giờ tan của "${late.name}"`;
  const inLate = check.in && active.find((shift) => timeToMinutes(hhmm(shift.startTime)) + f.inRemindAfterStartMin >= endOf(shift));
  if (inLate) errors.inRemindAfterStartMin ??= `Nhắc chấm vào phải trước giờ tan của "${inLate.name}"`;
  // A broken close time has its own message; do not blame the reminder for it.
  const outLate = check.out && !errors.outClosesAt && active.find((shift) => endOf(shift) + f.outRemindAfterEndMin >= closes);
  if (outLate) errors.outRemindAfterEndMin ??= `Nhắc chấm ra phải trước giờ đóng chấm ra, tính theo "${outLate.name}"`;
  return errors;
}

/** The clock times the window settings give one shift. */
export function shiftTimes(shift: ShiftConfig, f: PolicyForm) {
  const start = timeToMinutes(hhmm(shift.startTime));
  const end = timeToMinutes(hhmm(shift.endTime));
  const at = (minutes: number) => (Number.isFinite(minutes) ? minutesToTime(minutes) : "—");
  const closes = timeToMinutes(f.outClosesAt);
  // As PunchReminders.due on the server: a time at or after the close moves to 30 minutes before it, not before `floor`.
  const remind = (due: number, until: number, floor: number) => at(due >= until ? Math.max(until - 30, floor) : due);
  return {
    inOpens: at(start - f.inOpensBeforeMin),
    outCloses: at(closes),
    inRemind: remind(start + f.inRemindAfterStartMin, end, start),
    outRemind: remind(end + f.outRemindAfterEndMin, closes, end),
  };
}

/** The clock times the school settings give a sample lesson, 14:00–15:30. */
export function schoolExample(f: PolicyForm) {
  const at = (minutes: number) => (Number.isFinite(minutes) ? minutesToTime(minutes) : "—");
  return `Tiết 14:00–15:30: chấm vào từ ${at(840 - f.schoolInOpensBeforeMin)}, nhắc lúc ${at(840 - f.schoolInRemindBeforeMin)}, chấm ra tới ${at(930 + f.schoolOutClosesAfterMin)}`;
}
