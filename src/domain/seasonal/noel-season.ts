export type NoelPhase = "countdown" | "day";

/** Local dates, every year: countdown 22-24/12, greeting 25-26/12. `?noel=countdown|day|off` forces it for testing. */
export function noelPhase(date: Date, forced?: string | null): NoelPhase | null {
  if (forced === "countdown" || forced === "day") return forced;
  if (forced === "off" || date.getMonth() !== 11) return null;
  const day = date.getDate();
  if (day >= 22 && day <= 24) return "countdown";
  return day === 25 || day === 26 ? "day" : null;
}

// Read once at load so the override survives in-app navigation.
const forced = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("noel");

export const activeNoelPhase = () => noelPhase(new Date(), forced);

/** Only the admin and teacher shells are decorated; AMS, CRM and the student portal are not. */
export const isStaffPath = (pathname: string) => /^\/(admin|teacher)(\/|$)/.test(pathname);

export type NoelTime = "day" | "evening";

/**
 * `?noelTime=day|evening` (testing) wins, then the student's own pick, then the local clock:
 * day 06:00-17:59, evening otherwise. Anything else in either slot is ignored.
 */
export function noelTime(date: Date, forced?: string | null, pick?: string | null): NoelTime {
  const chosen = [forced, pick].find((value) => value === "day" || value === "evening");
  if (chosen) return chosen as NoelTime;
  const hour = date.getHours();
  return hour >= 6 && hour < 18 ? "day" : "evening";
}

const forcedTime = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("noelTime");

export const activeNoelTime = (pick?: string | null) => noelTime(new Date(), forcedTime, pick);
