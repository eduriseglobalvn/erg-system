import type { ShiftCommand, ShiftConfig } from "../../api/timekeeping-types";
import { hhmm } from "../../components/punch/punch-format";

export type ShiftForm = { name: string; start: string; end: string; workUnits: "0.5" | "1"; weekdays: number[]; active: boolean };
export type ShiftErrors = Partial<Record<"name" | "start" | "end" | "weekdays", string>>;

/** ISO weekdays 1..7. */
export const WEEKDAYS: ReadonlyArray<{ value: number; label: string }> = [
  { value: 1, label: "T2" },
  { value: 2, label: "T3" },
  { value: 3, label: "T4" },
  { value: 4, label: "T5" },
  { value: 5, label: "T6" },
  { value: 6, label: "T7" },
  { value: 7, label: "CN" },
];

/** The weekday chips of a shift, Monday first. */
export const daysOf = (shift: ShiftConfig) => WEEKDAYS.filter((day) => shift.weekdays?.includes(day.value));

/** Weekdays held by another switched-on shift, with its name: no two active shifts share a day. */
export function takenWeekdays(shifts: readonly ShiftConfig[], editingId?: string): Map<number, string> {
  const taken = new Map<number, string>();
  for (const shift of shifts) {
    if (!shift.active || shift.id === editingId) continue;
    for (const day of shift.weekdays ?? []) taken.set(day, shift.name ?? "ca khác");
  }
  return taken;
}

export const shiftToForm = (s?: ShiftConfig, taken: ReadonlyMap<number, string> = new Map()): ShiftForm => ({
  name: s?.name ?? "",
  start: hhmm(s?.startTime) || "08:00",
  end: hhmm(s?.endTime) || "17:00",
  workUnits: s?.workUnits === 0.5 ? "0.5" : "1",
  weekdays: s?.weekdays ? [...s.weekdays].sort((a, b) => a - b) : [1, 2, 3, 4, 5].filter((day) => !taken.has(day)),
  active: s?.active ?? true,
});

/** Same limits as the backend: start from 02:00, end by 23:00, end after start (HH:mm compares as text). */
export function validateShift(f: ShiftForm): ShiftErrors {
  const errors: ShiftErrors = {};
  if (!f.name.trim()) errors.name = "Nhập tên ca";
  if (!f.start || f.start < "02:00") errors.start = "Giờ vào ca không sớm hơn 02:00";
  if (!f.end || f.end > "23:00") errors.end = "Giờ tan ca không muộn hơn 23:00";
  else if (f.start && f.end <= f.start) errors.end = "Giờ tan ca phải sau giờ vào ca";
  if (f.weekdays.length === 0) errors.weekdays = "Chọn ít nhất một ngày trong tuần";
  return errors;
}

/** No `schoolId`: a company shift, for every school. */
export const formToShiftCommand = (f: ShiftForm): ShiftCommand => ({
  name: f.name.trim(),
  startTime: f.start,
  endTime: f.end,
  workUnits: Number(f.workUnits),
  weekdays: f.weekdays,
  active: f.active,
});

/** Said before a running shift is switched off, from the list or from the dialog. */
export const stopShiftWarning = (shift: ShiftConfig) =>
  `Từ hôm nay, các ngày ${daysOf(shift).map((day) => day.label).join(", ")} không ai chấm công ca này, không ai được nhắc và không ai bị ghi vắng. Công các ngày đã qua không đổi. Nếu hôm nay đã có người chấm ca này thì việc tắt áp dụng từ ngày mai.`;
