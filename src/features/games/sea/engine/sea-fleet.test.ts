import { describe, expect, it } from "vitest";

import { SHIPS, berthCells, emptyLayout, fits, heldBerth, randomLayout, turned, type Layout } from "@/features/games/sea/engine/sea-fleet";

const SIDE = 8;
const WATER = { level: 1, side: SIDE, sizes: SHIPS, rocks: [] };
const EMPTY_LAYOUT = emptyLayout(WATER);
const lay = (...berths: Layout): Layout => SHIPS.map((_, index) => berths[index] ?? null);

describe("placing ships", () => {
  it("keeps a ship inside the sea and off the others", () => {
    expect(fits(EMPTY_LAYOUT, 0, { cell: 3, across: true }, WATER)).toBe(true);
    expect(fits(EMPTY_LAYOUT, 0, { cell: 4, across: true }, WATER)).toBe(false);
    expect(fits(EMPTY_LAYOUT, 0, { cell: 4 * SIDE, across: false }, WATER)).toBe(false);
    const layout = lay({ cell: 0, across: true });
    expect(fits(layout, 1, { cell: 2, across: false }, WATER)).toBe(false);
    expect(fits(layout, 1, { cell: SIDE, across: true }, WATER)).toBe(true);
    // A ship is never in its own way.
    expect(fits(layout, 0, { cell: 1, across: true }, WATER)).toBe(true);
  });

  it("holds a ship by the square it was taken by, and never over the edge", () => {
    expect(heldBerth(0, 3 * SIDE + 4, 2, true, WATER)).toEqual({ cell: 3 * SIDE + 2, across: true });
    expect(heldBerth(0, 3 * SIDE, 2, true, WATER).cell).toBe(3 * SIDE);
    expect(heldBerth(0, 3 * SIDE + 7, 2, true, WATER).cell).toBe(3 * SIDE + 3);
    expect(heldBerth(0, 7 * SIDE + 7, 2, false, WATER).cell).toBe(3 * SIDE + 7);
  });

  it("turns a ship on the spot, away from the edge, but not onto another", () => {
    expect(turned(lay({ cell: 7 * SIDE, across: true }), 0, WATER)).toEqual({ cell: 3 * SIDE, across: false });
    expect(turned(lay({ cell: 0, across: true }, { cell: 2 * SIDE, across: true }), 0, WATER)).toBeNull();
  });

  it("fills up with random ships that all fit, and leaves the placed ones", () => {
    for (let round = 0; round < 50; round++) {
      const layout = randomLayout(WATER, lay({ cell: 0, across: true }));
      expect(layout[0]).toEqual({ cell: 0, across: true });
      const cells = layout.flatMap((berth, index) => berthCells(berth!, SHIPS[index], SIDE));
      expect(new Set(cells).size).toBe(14);
      layout.forEach((berth, index) => expect(fits(layout, index, berth!, WATER)).toBe(true));
    }
  });

  it("keeps off the rocks, and starts again when the placed ships leave no room", () => {
    const rocks = [3, 11, 19];
    expect(fits(EMPTY_LAYOUT, 0, { cell: 0, across: true }, { ...WATER, rocks })).toBe(false);
    for (let round = 0; round < 50; round++) {
      const layout = randomLayout({ level: 2, side: 6, sizes: [4, 3, 2], rocks });
      expect(layout.flatMap((berth, index) => berthCells(berth!, [4, 3, 2][index], 6)).filter((cell) => rocks.includes(cell))).toEqual([]);
    }
    // Only the first row is free, and the ship of two lies in the middle of it.
    const narrow = { level: 2, side: 5, sizes: [3, 2], rocks: Array.from({ length: 20 }, (_, index) => index + 5) };
    expect(randomLayout(narrow, [null, { cell: 1, across: true }]).every(Boolean)).toBe(true);
  });
});
