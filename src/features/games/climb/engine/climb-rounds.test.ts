import { describe, expect, it } from "vitest";

import { advanceDeck, landingLedge, launchMeters } from "@/features/games/climb/engine/climb-rounds";

describe("climb rounds", () => {
  it("pays more meters for more right answers", () => {
    const at = { peak: 80, current: 40 };
    for (const kind of ["START", "RETURN", "QUICK"] as const) {
      const paid = [0, 1, 2, 3].map((correct) => launchMeters(kind, correct, at));
      expect(paid).toEqual([...paid].sort((a, b) => a - b));
      expect(new Set(paid).size).toBe(4);
    }
    expect(launchMeters("RETURN", 0, at)).toBe(20);
    expect(launchMeters("RETURN", 3, at)).toBe(80);
    expect(launchMeters("QUICK", 0, at)).toBe(40);
  });

  it("lands on the nearest ledge, not below the lowest allowed and not on the finish", () => {
    const heights = [0, 6, 12, 18, 25, 30];
    expect(landingLedge(heights, 13, 1)).toBe(2);
    expect(landingLedge(heights, 0, 1)).toBe(1);
    expect(landingLedge(heights, 12, 3)).toBe(3);
    expect(landingLedge(heights, 500, 1)).toBe(4);
  });

  it("brings a wrong question back after three others and keeps every question", () => {
    expect(advanceDeck(["a", "b", "c", "d", "e"], false)).toEqual(["b", "c", "d", "a", "e"]);
    expect(advanceDeck(["a", "b", "c", "d", "e"], true)).toEqual(["b", "c", "d", "e", "a"]);
    expect(advanceDeck(["a", "b"], false)).toEqual(["b", "a"]);
  });
});
