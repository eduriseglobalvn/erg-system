import { formatDateVi, formatTimeVi } from "@/domain/formatters/format-date";

const pad = (n: number) => String(n).padStart(2, "0");
const WEEKDAYS = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

/** HH:mm:ss, 24 hours. format-date.ts has no seconds variant. */
export const hms = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

/** "Thứ Sáu, 06/11/2026": the weekday name is the only part format-date.ts lacks. */
export const weekdayDateVi = (d: Date) => `${WEEKDAYS[d.getDay()]}, ${formatDateVi(d)}`;

/** "2026-10-14" → "Thứ Tư, 14/10/2026", read as a local date (no UTC shift). */
export const longDate = (iso: string) => weekdayDateVi(new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))));

/** "yyyy-MM" period key of the month the server clock is in. */
export const periodOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/** "07:30:00" -> "07:30" (time-only strings, which formatTimeVi cannot parse); ISO date-times go through formatTimeVi. */
export function hhmm(value: string | null | undefined): string {
  if (!value) return "";
  const time = /^(\d{2}):(\d{2})/.exec(value);
  if (time) return `${time[1]}:${time[2]}`;
  return formatTimeVi(value);
}

/** How a punch was made. WEB and REMOTE are current; the GPS and face ones are on older punches. */
const METHOD_LABEL: Record<string, string> = {
  ADMIN: "Phòng đào tạo sửa",
  WEB: "Trên web",
  REMOTE: "Từ xa",
  GPS: "GPS",
  GPS_FACE: "Khuôn mặt + GPS",
  REMOTE_FACE: "Từ xa + khuôn mặt",
};
export const methodLabel = (method: string | undefined) => (method ? (METHOD_LABEL[method] ?? method) : "");

/** Minutes from midnight to "HH:mm"; 1440 is "24:00". Anything past the day's end is shown as "24:00". */
export function minutesToTime(minutes: number): string {
  const value = Math.min(1440, Math.max(0, minutes));
  return `${pad(Math.floor(value / 60))}:${pad(value % 60)}`;
}

/** "HH:mm" (up to "24:00") to minutes from midnight; NaN for anything else. */
export function timeToMinutes(time: string): number {
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(time.trim());
  const total = match ? Number(match[1]) * 60 + Number(match[2]) : Number.NaN;
  return total <= 1440 ? total : Number.NaN;
}

/** Where the page scrolls when a reminder or a push notification opens it. */
export const SCHOOL_BLOCK_ID = "tai-truong";
/** One school's card; the popup and the push link name it in their hash. */
export const schoolBlockId = (schoolId?: string) => `${SCHOOL_BLOCK_ID}-${schoolId ?? ""}`;
