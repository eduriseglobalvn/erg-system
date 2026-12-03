import { describe, expect, it } from "vitest";

import { formatLpDelta, lpProgress, nextRankStep, placementLabel, rankLpLabel, reasonLabel, unseenChanges } from "@/features/elearning/student-tier/tier-format";

describe("LP formatting", () => {
  it("labels a rank with its LP", () => {
    expect(rankLpLabel("bac", 3, 47)).toBe("Bạc 3 · 47 LP");
    expect(rankLpLabel("ct", null, 312)).toBe("Cao thủ · 312 LP");
  });
  it("signs deltas with a true minus", () => {
    expect(formatLpDelta(17)).toBe("+17");
    expect(formatLpDelta(-20)).toBe("−20");
    expect(formatLpDelta(0)).toBe("0");
  });
  it("names every reason", () => {
    expect(reasonLabel({ reason: "LATE", delta: -20 })).toBe("Nộp trễ −20");
    expect(reasonLabel({ reason: "RUSHED", delta: -10 })).toBe("Nộp bừa −10");
    expect(reasonLabel({ reason: "MISSED", delta: -50 })).toBe("Bỏ bài −50");
    expect(reasonLabel({ reason: "SUBMIT", delta: 17 })).toBe("Điểm bài +17");
    expect(reasonLabel({ reason: "SEASON_RESET", delta: 0 })).toBe("Sang mùa mới");
  });
  it("counts placement games played", () => {
    expect(placementLabel(3)).toBe("Định vị 0/3");
    expect(placementLabel(1)).toBe("Định vị 2/3");
  });
});

describe("nextRankStep", () => {
  it("climbs a division, then the next tier, and stops at Cao thủ", () => {
    expect(nextRankStep("bac", 3)).toEqual({ tier: "bac", division: 2 });
    expect(nextRankStep("bac", 1)).toEqual({ tier: "vang", division: 4 });
    expect(nextRankStep("kc", 1)).toEqual({ tier: "ct", division: null });
    expect(nextRankStep("ct", null)).toBeNull();
    expect(nextRankStep("bac", null)).toEqual({ tier: "bac", division: 3 });
  });
});

describe("lpProgress", () => {
  it("fills 0..100 LP and clamps", () => {
    expect(lpProgress(47)).toBeCloseTo(0.47);
    expect(lpProgress(-5)).toBe(0);
    expect(lpProgress(140)).toBe(1);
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
