import { activePreview } from "./season-preview";

export type NoelPhase = "countdown" | "day";

/** Local dates, every year: countdown 20-24/12 (from 5 days before the day), greeting 25-26/12. */
export function noelPhase(date: Date): NoelPhase | null {
  if (date.getMonth() !== 11) return null;
  const day = date.getDate();
  if (day >= 20 && day <= 24) return "countdown";
  return day === 25 || day === 26 ? "day" : null;
}

export const activeNoelPhase = () => (activePreview ? (activePreview.event === "noel" ? activePreview.phase : null) : noelPhase(new Date()));

/** Only the admin and teacher shells are decorated; AMS, CRM and the student portal are not. */
export const isStaffPath = (pathname: string) => /^\/(admin|teacher)(\/|$)/.test(pathname);

export type NoelTime = "day" | "evening";

/**
 * A preview's `time` wins, then the student's own pick, then the local clock:
 * day 06:00-17:59, evening otherwise. Anything else in either slot is ignored.
 */
export function noelTime(date: Date, forced?: string | null, pick?: string | null): NoelTime {
  const chosen = [forced, pick].find((value) => value === "day" || value === "evening");
  if (chosen) return chosen as NoelTime;
  const hour = date.getHours();
  return hour >= 6 && hour < 18 ? "day" : "evening";
}

export const activeNoelTime = (pick?: string | null) => noelTime(new Date(), activePreview?.time, pick);
