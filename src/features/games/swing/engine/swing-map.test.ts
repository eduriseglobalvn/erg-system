import { describe, expect, it } from "vitest";

import { PIXELS_PER_METER, RESTS, SUMMIT_METERS, surfaceAt, WORLD } from "@/features/games/swing/engine/swing-map";

describe("the cliff", () => {
  it("has rock under both hands at every place to hang", () => {
    for (const rest of RESTS) for (const x of [rest.x - 34, rest.x + 34]) expect([rest.h, surfaceAt(x, rest.h)]).toEqual([rest.h, "grip"]);
  });

  it("goes past the summit and has moss to slip on", () => {
    expect(WORLD.top).toBeGreaterThan(SUMMIT_METERS * PIXELS_PER_METER + 300);
    expect(surfaceAt(230, 340)).toBe("slick");
    expect(surfaceAt(-50, -900)).toBeNull();
  });

  it("goes up from rest to rest", () => {
    for (let i = 1; i < RESTS.length; i += 1) expect(RESTS[i].h).toBeGreaterThanOrEqual(RESTS[i - 1].h);
  });
});
