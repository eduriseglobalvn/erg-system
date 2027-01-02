import type { MonthDayView, RequestView } from "../api/timekeeping-types";
import { MISSING_TITLE } from "../components/my-timesheet/timesheet-summary";
import { hhmm } from "../components/punch/punch-format";
import { dayCodeFor, type DayCodeTone } from "./day-codes";

/** `excuse`: the late arrival or early leave was approved. `running`: today, checked in and not out yet. */
export type MonthDay = MonthDayView & { excuse?: "LATE" | "EARLY" | "BOTH" | null; running?: boolean };

export type DayMark = { tone: DayCodeTone; label: string; times: string; missing: boolean };

const EXCUSED = { LATE: "Muộn, đã duyệt", EARLY: "Về sớm, đã duyệt", BOTH: "Muộn, về sớm, đã duyệt" } as const;

/** What a calendar cell says about a day, or null when there is nothing to say (day off, no record yet). */
export function dayMark(day: MonthDay | undefined): DayMark | null {
  if (!day?.status || day.status === "OFF") return null;
  if (day.running) return { tone: "info", label: "Đang làm", times: `${hhmm(day.inTime)}–…`, missing: false };
  const code = dayCodeFor(day.status, day.leaveKind);
  const start = hhmm(day.inTime);
  const end = hhmm(day.outTime);
  const missing = day.status === "MISSING_PUNCH";
  // An approved explanation can stand in for a punch: such a day shows only the punch that was made.
  const times = start && end ? `${start}–${end}` : missing && (start || end) ? `${start || "?"}–${end || "?"}` : start || end;
  if (missing) return { tone: "error", label: times ? (end ? MISSING_TITLE.IN : MISSING_TITLE.OUT) : code.label, times, missing: true };
  if (day.status === "LATE_EARLY" && day.excuse) return { tone: "success", label: EXCUSED[day.excuse], times, missing: false };
  return { tone: code.tone, label: code.label, times, missing: false };
}

/** Days from `from` to `to` (yyyy-MM-dd) that a pending request is about. */
export function pendingDates(requests: readonly RequestView[], dates: readonly string[]): Set<string> {
  const covers = (r: RequestView, date: string) => (r.workDate ? r.workDate === date : Boolean(r.fromDate) && date >= r.fromDate! && date <= (r.toDate ?? r.fromDate!));
  return new Set(dates.filter((date) => requests.some((r) => r.status === "PENDING" && covers(r, date))));
}
