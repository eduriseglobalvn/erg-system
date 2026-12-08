import { describe, expect, it } from "vitest";

import { leaderboardClosesIn, leaderboardCountdown, leaderboardSeasonLabel } from "@/features/elearning/class-leaderboard/leaderboard-period";

describe("leaderboard period", () => {
  it("names the school year the board counts", () => {
    expect(leaderboardSeasonLabel(new Date(2026, 8, 1))).toBe("Năm học 2026–2027");
    expect(leaderboardSeasonLabel(new Date(2027, 2, 16))).toBe("Năm học 2026–2027");
    expect(leaderboardSeasonLabel(new Date(2027, 7, 31))).toBe("Năm học 2026–2027");
  });

  it("counts down to the close", () => {
    const now = new Date("2026-11-12T10:00:00Z");
    expect(leaderboardClosesIn("2026-11-15T00:00:00Z", now)).toBe("Chốt sau 2 ngày 14 giờ");
    expect(leaderboardClosesIn("2026-11-12T15:30:00Z", now)).toBe("Chốt sau 5 giờ");
    expect(leaderboardClosesIn("2026-11-12T10:20:00Z", now)).toBe("Sắp chốt bảng");
    expect(leaderboardClosesIn("not a date", now)).toBe("");
  });

  it("splits the time left into days, hours and minutes", () => {
    const now = new Date("2026-11-12T10:00:00Z");
    expect(leaderboardCountdown("2026-11-15T00:32:00Z", now)).toEqual({ days: 2, hours: 14, minutes: 32 });
    expect(leaderboardCountdown("2026-11-11T00:00:00Z", now)).toBeNull();
  });
});
