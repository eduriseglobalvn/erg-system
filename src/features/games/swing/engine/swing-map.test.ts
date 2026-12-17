import { describe, expect, it } from "vitest";

import terrain from "@/features/games/swing/assets/terrain.json";
import { CHUNK, chunkSurfaceAt, createCliff, PIXELS_PER_METER, SEAMS, tierFor } from "@/features/games/swing/engine/swing-map";

const tierOf = (chunk: number) => terrain.chunks[chunk].tier;
const bottomMeters = (k: number) => (CHUNK.bottom + k * CHUNK.height) / PIXELS_PER_METER;

describe("the endless cliff", () => {
  it("stacks the same chunks for the same seed, starting at the sea", () => {
    const a = createCliff(7);
    const b = createCliff(7);
    for (let k = 50; k >= 0; k -= 1) expect(a.chunkAt(k)).toBe(b.chunkAt(k));
    expect(tierOf(a.chunkAt(0))).toBe("base");
  });

  it("never puts a chunk on top of itself", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const cliff = createCliff(seed);
      for (let k = 0; k < 60; k += 1) expect(cliff.chunkAt(k)).not.toBe(cliff.chunkAt(k + 1));
    }
  });

  it("gets harder with height", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const cliff = createCliff(seed);
      for (let k = 1; k < 60; k += 1) {
        const tier = tierOf(cliff.chunkAt(k));
        if (bottomMeters(k) < 60) expect(tier).toBe("easy");
        if (bottomMeters(k) >= 240) expect(tier).not.toBe("easy");
      }
    }
    expect(tierFor(30, 0.99)).toBe("easy");
    expect(tierFor(300, 0)).not.toBe("easy");
  });

  it("has a hold at every seam of every chunk", () => {
    terrain.chunks.forEach((chunk, i) => {
      for (const seam of SEAMS) if (chunk.tier !== "base" || seam.h > CHUNK.height / 2) expect([chunk.name, seam, chunkSurfaceAt(i, seam.x, seam.h)]).toEqual([chunk.name, seam, "grip"]);
    });
  });

  it("reads the second chunk above the first", () => {
    const cliff = createCliff(5);
    const h = CHUNK.bottom + CHUNK.height + 1;
    for (const x of [500, 1200, 1900]) {
      const own = chunkSurfaceAt(cliff.chunkAt(1), x, 1);
      if (own === "grip") expect(cliff.surfaceAt(x, h)).toBe("grip");
    }
    expect(cliff.surfaceAt(-50, -900)).toBeNull();
  });

  it("has places to hang all the way up, with rock under both hands", () => {
    const cliff = createCliff(11);
    const rests = cliff.restsUpTo(500 * PIXELS_PER_METER);
    for (let i = 1; i < rests.length; i += 1) expect(rests[i].h).toBeGreaterThanOrEqual(rests[i - 1].h);
    expect(rests.at(-1)!.h).toBeGreaterThan(490 * PIXELS_PER_METER);
    for (const rest of rests) for (const x of [rest.x - 34, rest.x, rest.x + 34]) expect([rest, cliff.surfaceAt(x, rest.h)]).toEqual([rest, "grip"]);
  });
});
