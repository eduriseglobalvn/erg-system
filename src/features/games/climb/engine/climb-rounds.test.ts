import { describe, expect, it } from "vitest";

import { CLIMB_MAPS } from "@/features/games/climb/engine/climb-level";
import { landingLedge, launchMeters } from "@/features/games/climb/engine/climb-rounds";

describe("climb rounds", () => {
  it("pays more meters for more right answers", () => {
    for (const kind of ["START", "QUICK"] as const) {
      const paid = [0, 1, 2, 3].map((correct) => launchMeters(kind, correct, 40));
      expect(paid).toEqual([...paid].sort((a, b) => a - b));
      expect(new Set(paid).size).toBe(4);
    }
    expect(launchMeters("QUICK", 0, 40)).toBe(40);
  });

  it("lands on the nearest ledge, not below the lowest allowed and not on the finish", () => {
    const path = [0, 6, 12, 18, 25, 30].map((h) => ({ h }));
    expect(landingLedge(path, 13, 1)).toBe(2);
    expect(landingLedge(path, 0, 1)).toBe(1);
    expect(landingLedge(path, 12, 3)).toBe(3);
    expect(landingLedge(path, 500, 1)).toBe(4);
  });

  it("never launches anybody onto a ledge that breaks or fades away", () => {
    for (const { path } of Object.values(CLIMB_MAPS)) {
      for (let target = 0; target <= 2500; target += 25) {
        const { cracks, fades } = path[landingLedge(path, target, 1)];
        expect(cracks).toBeFalsy();
        expect(fades).toBeUndefined();
      }
    }
  });
});
