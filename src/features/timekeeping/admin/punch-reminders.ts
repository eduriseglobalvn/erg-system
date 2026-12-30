import type { PunchReminder, TodayPerson } from "../api/timekeeping-types";

/** `now` is server time; an instant still ahead of it reads as just now. */
export function agoLabel(at: string, now: Date): string {
  const minutes = Math.floor((now.getTime() - Date.parse(at)) / 60_000);
  if (minutes < 1) return "vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} giờ${rest ? ` ${rest} phút` : ""} trước`;
}

export function reminderSummary(reminders: readonly PunchReminder[] | undefined, userId: string, now: Date): string | null {
  const times = (reminders ?? []).flatMap((r) => (r.userId === userId && r.at ? [r.at] : []));
  if (times.length === 0) return null;
  const latest = times.reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a));
  return `Đã nhắc ${times.length} lần · ${times.length > 1 ? "gần nhất " : ""}${agoLabel(latest, now)}`;
}

const PERIOD_NOTES = { SOON: "Có tiết trong 30 phút tới", TODAY: "Hôm nay có tiết", NONE: "Hôm nay không có tiết" };

export function periodNoteLabel(note: TodayPerson["periodNote"]): string | null {
  return note ? PERIOD_NOTES[note] : null;
}

/** False only when the server says so: an older backend sends neither the roster nor `canRemind`. */
export function mayRemind(people: readonly TodayPerson[] | null | undefined, userId: string): boolean {
  return people?.find((person) => person.userId === userId)?.canRemind !== false;
}
