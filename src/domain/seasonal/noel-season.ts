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
