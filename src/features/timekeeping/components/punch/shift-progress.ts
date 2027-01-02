import type { TodayView } from "../../api/timekeeping-types";
import { hhmm, timeToMinutes } from "./punch-format";

const minutesOf = (date: Date) => date.getHours() * 60 + date.getMinutes();

/** Share of the shift gone by at `now`, 0 to 1. */
export function shiftProgress(today: TodayView | undefined, now: Date): number {
  const start = timeToMinutes(hhmm(today?.shift?.start));
  const end = timeToMinutes(hhmm(today?.shift?.end));
  if (!(end > start)) return 0;
  return Math.min(1, Math.max(0, (minutesOf(now) - start) / (end - start)));
}

const span = (minutes: number) => [minutes >= 60 ? `${Math.floor(minutes / 60)} giờ` : "", minutes % 60 || minutes < 60 ? `${minutes % 60} phút` : ""].filter(Boolean).join(" ");

/** One line about where the day stands: when it starts, what is left, or that it is done. */
export function shiftSentence(today: TodayView, now: Date): string {
  if (today.out) return `Đã chấm ra lúc ${hhmm(today.out.serverTime)}`;
  const start = timeToMinutes(hhmm(today.shift?.start));
  const end = timeToMinutes(hhmm(today.shift?.end));
  if (!(end > start)) return "";
  const at = minutesOf(now);
  if (!today.in) return at < start ? `Vào ca sau ${span(start - at)}` : "Hôm nay chưa chấm vào";
  return at < end ? `Còn ${span(end - at)} là hết ca` : "Đã hết ca, nhớ chấm ra";
}

export const greeting = (now: Date) => (now.getHours() < 11 ? "Chào buổi sáng" : now.getHours() < 13 ? "Chào buổi trưa" : now.getHours() < 18 ? "Chào buổi chiều" : "Chào buổi tối");
