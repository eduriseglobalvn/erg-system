import { describe, expect, it } from "vitest";

import { emblemOf, formatLpDelta, lpProgress, nextRankStep, rankLpLabel, rankStatusLabel, reasonLabel, seriesBackfillLabel, unseenChanges } from "@/features/elearning/student-tier/tier-format";

describe("XP formatting", () => {
  it("labels a rank with its XP", () => {
    expect(rankLpLabel("bac", 3, 47)).toBe("Bạc 3 · 47 XP");
    expect(rankLpLabel("ct", null, 312)).toBe("Cao thủ · 312 XP");
  });
  it("signs deltas with a true minus", () => {
    expect(formatLpDelta(17)).toBe("+17");
    expect(formatLpDelta(-20)).toBe("−20");
    expect(formatLpDelta(0)).toBe("0");
  });
  it("names every reason", () => {
    expect(reasonLabel({ reason: "LATE", delta: -20 })).toBe("Nộp trễ −20");
    expect(reasonLabel({ reason: "RUSHED", delta: -10 })).toBe("Nộp vội −10");
    expect(reasonLabel({ reason: "MISSED", delta: -50 })).toBe("Bỏ bài −50");
    expect(reasonLabel({ reason: "ACCURACY", delta: 45 })).toBe("Làm đúng +45");
    expect(reasonLabel({ reason: "SPEED", delta: 6 })).toBe("Làm nhanh +6");
    expect(reasonLabel({ reason: "ON_TIME", delta: 10 })).toBe("Nộp đúng hạn +10");
    expect(reasonLabel({ reason: "REDO", delta: -7 })).toBe("Làm lại: giảm −7");
    expect(reasonLabel({ reason: "SEASON_RESET", delta: 0 })).toBe("Sang mùa mới");
    expect(reasonLabel({ reason: "SEASON_RESET", delta: -40 })).toBe("Reset mùa: trừ XP −40");
    expect(reasonLabel({ reason: "PLACEMENT_DONE", delta: 0 })).toBe("Kết quả xếp hạng đầu mùa");
    expect(reasonLabel({ reason: "RULES", delta: 7 })).toContain("Điều chỉnh do đổi luật");
    expect(reasonLabel({ reason: "REDO_BACKFILL", delta: 96 })).toBe("Bù XP làm lại (đổi luật) +96");
  });
});

describe("rankStatusLabel", () => {
  const base = { inSeries: false, seriesWins: 0, seriesLosses: 0, seriesGamesLeft: 0 };
  it("shows tier, division and XP", () => {
    expect(rankStatusLabel({ ...base, tierKey: "dong", division: 2, lp: 45 })).toBe("Đồng 2 · 45 XP");
  });
  it("shows the promotion series instead while one runs", () => {
    expect(rankStatusLabel({ tierKey: "dong", division: 1, lp: 100, inSeries: true, seriesWins: 1, seriesLosses: 0, seriesGamesLeft: 2 })).toBe("Chuỗi thăng hạng 1–0, còn 2 trận");
  });
  it("starts a new student at Gỗ 4 · 0 XP", () => {
    expect(rankStatusLabel({ ...base, tierKey: "go", division: 4, lp: 0 })).toBe("Gỗ 4 · 0 XP");
    expect(rankStatusLabel({ ...base, tierKey: null, division: null, lp: 0 })).toBe("Gỗ 4 · 0 XP");
  });
});

describe("nextRankStep", () => {
  it("climbs a division, then the next tier, and stops at Cao thủ", () => {
    expect(nextRankStep("bac", 3)).toEqual({ tier: "bac", division: 2 });
    expect(nextRankStep("bac", 1)).toEqual({ tier: "vang", division: 4 });
    expect(nextRankStep("kc", 1)).toEqual({ tier: "ct", division: null });
    expect(nextRankStep("bk", 1)).toEqual({ tier: "lb", division: 4 });
    expect(nextRankStep("lb", 1)).toEqual({ tier: "kc", division: 4 });
    expect(nextRankStep("ct", null)).toBeNull();
    expect(nextRankStep("bac", null)).toEqual({ tier: "bac", division: 3 });
  });
});

describe("lpProgress", () => {
  it("fills 0..200 XP and clamps", () => {
    expect(lpProgress(94)).toBeCloseTo(0.47);
    expect(lpProgress(-5)).toBe(0);
    expect(lpProgress(240)).toBe(1);
  });
  it("uses the tier's XP per division", () => {
    expect(lpProgress(350, "bac")).toBeCloseTo(0.5);
    expect(lpProgress(1100, "lb")).toBeCloseTo(0.5);
    expect(lpProgress(1500, "kc")).toBeCloseTo(0.5);
    expect(lpProgress(5000, "ct")).toBe(1);
  });
});

describe("emblemOf", () => {
  it("gives a challenger the Thách đấu emblem and drops unknown tiers", () => {
    expect(emblemOf("ct", true)).toBe("td");
    expect(emblemOf("ct", false, true)).toBe("dct");
    expect(emblemOf(null, false, true)).toBeNull();
    expect(emblemOf("bac")).toBe("bac");
    expect(emblemOf("xyz", true)).toBeNull();
  });
});

describe("unseenChanges", () => {
  const changes = [{ id: "c3" }, { id: "c2" }, { id: "c1" }];
  it("shows nothing on the first visit", () => {
    expect(unseenChanges(changes, null)).toEqual([]);
  });
  it("returns the changes newer than the last seen one", () => {
    expect(unseenChanges(changes, "c2")).toEqual([{ id: "c3" }]);
    expect(unseenChanges(changes, "c3")).toEqual([]);
  });
  it("treats every change as new when the last seen one fell off the list", () => {
    expect(unseenChanges(changes, "c0")).toHaveLength(3);
  });
});

describe("series labels", () => {
  it("names the make-up XP from the backfill reason delta, not a total", () => {
    const row = { kind: "SERIES_BACKFILL", assignmentTitle: "Bài 3", at: "2026-12-18T03:00:00Z", reasons: [{ reason: "SERIES_BACKFILL", delta: 120 }, { reason: "SERIES_WIN", delta: 0 }] };
    expect(seriesBackfillLabel(row)).toBe("+120 XP bù · Bài 3 · 18/12/2026");
    expect(seriesBackfillLabel({ ...row, kind: "SUBMIT" })).toBeNull();
    expect(reasonLabel({ reason: "SERIES_MANUAL_CANCEL", delta: 0 })).toBe("Giáo viên huỷ chuỗi thăng hạng");
  });
});
