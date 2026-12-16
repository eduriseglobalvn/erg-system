import { describe, expect, it } from "vitest";

import { readRopeMessage, ROPE, ropeCatches, ropeCeiling, type MateState } from "@/features/games/climb/engine/climb-rope";

const heights = [0, 130, 260, 390, 520, 650, 780];
const mate: MateState = { x: 0, h: 390, facing: 1, mode: "free", ledge: 3, holds: true, opening: null, by: null };

describe("rope", () => {
  it("stops the climb at its length above the mate's ledge, not above a jumping mate", () => {
    expect(ropeCeiling({ ...mate, h: 560 }, heights)).toBe(390 + ROPE.length);
  });

  it("hangs the ceiling on a hanging mate, and drops it for a carried one", () => {
    expect(ropeCeiling({ ...mate, mode: "hanging", h: 150 }, heights)).toBe(150 + ROPE.length);
    expect(ropeCeiling({ ...mate, mode: "carried" }, heights)).toBe(Infinity);
  });

  it("catches a fall below both ledges", () => {
    const falling = (h: number) => ({ h, vh: -500 });
    expect(ropeCatches(falling(195), 6, mate, heights)).toBe(false);
    expect(ropeCatches(falling(185), 6, mate, heights)).toBe(true);
    // The lower climber may jump around on the ledges far below the mate.
    expect(ropeCatches(falling(100), 1, mate, heights)).toBe(false);
  });

  it("does not hold when the mate falls too", () => {
    expect(ropeCatches({ h: 50, vh: -500 }, 6, { ...mate, holds: false }, heights)).toBe(false);
  });

  it("takes only whole messages of this game from another browser", () => {
    expect(readRopeMessage({ type: "state", state: mate, stage: 0 }, 10)).toEqual({ type: "state", state: mate });
    expect(readRopeMessage({ type: "pull", ledge: 4 }, 10)).toEqual({ type: "pull", ledge: 4 });
    for (const bad of [null, "pull", { type: "pull", ledge: 10 }, { type: "pull", ledge: 1.5 }, { type: "state" }, { type: "state", state: { ...mate, h: Infinity } }, { type: "state", state: { ...mate, mode: "flying" } }]) {
      expect(readRopeMessage(bad, 10)).toBeNull();
    }
  });
});
