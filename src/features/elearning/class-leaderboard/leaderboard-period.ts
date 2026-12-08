/** XP counts per season, and a season is the school year, 1 Sep – 31 Aug (owner, 08/12/2026), as on the backend. */
export function leaderboardSeasonLabel(now = new Date()) {
  const start = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  return `Năm học ${start}–${start + 1}`;
}

/** Days, hours and minutes left until the board closes; null when the date is unreadable or already past. */
export function leaderboardCountdown(endsAt: string, now = new Date()) {
  const ms = new Date(endsAt).getTime() - now.getTime();
  if (Number.isNaN(ms) || ms < 0) return null;
  const minutes = Math.floor(ms / 60_000);
  return { days: Math.floor(minutes / 1440), hours: Math.floor(minutes / 60) % 24, minutes: minutes % 60 };
}

/** "Chốt sau 2 ngày 14 giờ" until the period's board closes; "" when the date is unreadable. */
export function leaderboardClosesIn(endsAt: string, now = new Date()) {
  const ms = new Date(endsAt).getTime() - now.getTime();
  if (Number.isNaN(ms)) return "";
  const hours = Math.floor(ms / 3_600_000);
  if (hours < 1) return "Sắp chốt bảng";
  const days = Math.floor(hours / 24);
  return days ? `Chốt sau ${days} ngày ${hours % 24} giờ` : `Chốt sau ${hours} giờ`;
}
