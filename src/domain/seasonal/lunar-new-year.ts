/** First day of the lunar new year. shortcut: a list up to 2032, add years (or a lunar calendar) before it runs out. */
export const LUNAR_NEW_YEAR = ["2027-02-06", "2028-01-26", "2029-02-13", "2030-02-03", "2031-01-23", "2032-02-11"].map((day) => {
  const [year, month, first] = day.split("-").map(Number);
  return new Date(year!, month! - 1, first);
});

/** Days from the first lunar day, when `date` is one of the eight decorated ones: -5 (25 Chạp) to 2 (mùng 3). */
export function lunarOffset(date: Date): number | null {
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  for (const first of LUNAR_NEW_YEAR) {
    const days = Math.round((today - first.getTime()) / 86_400_000);
    if (days >= -5 && days <= 2) return days;
  }
  return null;
}
