import { describe, expect, it } from "vitest";

import { EMPTY_LAYOUT, SHIPS, berthCells, fits, heldBerth, randomLayout, turned, type Layout } from "@/features/games/sea/engine/sea-fleet";

const SIDE = 8;
const lay = (...berths: Layout): Layout => SHIPS.map((_, index) => berths[index] ?? null);

describe("placing ships", () => {
  it("keeps a ship inside the sea and off the others", () => {
    expect(fits(EMPTY_LAYOUT, 0, { cell: 3, across: true }, SIDE)).toBe(true);
    expect(fits(EMPTY_LAYOUT, 0, { cell: 4, across: true }, SIDE)).toBe(false);
    expect(fits(EMPTY_LAYOUT, 0, { cell: 4 * SIDE, across: false }, SIDE)).toBe(false);
    const layout = lay({ cell: 0, across: true });
    expect(fits(layout, 1, { cell: 2, across: false }, SIDE)).toBe(false);
    expect(fits(layout, 1, { cell: SIDE, across: true }, SIDE)).toBe(true);
    // A ship is never in its own way.
    expect(fits(layout, 0, { cell: 1, across: true }, SIDE)).toBe(true);
  });

  it("holds a ship by the square it was taken by, and never over the edge", () => {
    expect(heldBerth(0, 3 * SIDE + 4, 2, true, SIDE)).toEqual({ cell: 3 * SIDE + 2, across: true });
    expect(heldBerth(0, 3 * SIDE, 2, true, SIDE).cell).toBe(3 * SIDE);
    expect(heldBerth(0, 3 * SIDE + 7, 2, true, SIDE).cell).toBe(3 * SIDE + 3);
    expect(heldBerth(0, 7 * SIDE + 7, 2, false, SIDE).cell).toBe(3 * SIDE + 7);
  });

  it("turns a ship on the spot, away from the edge, but not onto another", () => {
    expect(turned(lay({ cell: 7 * SIDE, across: true }), 0, SIDE)).toEqual({ cell: 3 * SIDE, across: false });
    expect(turned(lay({ cell: 0, across: true }, { cell: 2 * SIDE, across: true }), 0, SIDE)).toBeNull();
  });

  it("fills up with random ships that all fit, and leaves the placed ones", () => {
    for (let round = 0; round < 50; round++) {
      const layout = randomLayout(SIDE, lay({ cell: 0, across: true }));
      expect(layout[0]).toEqual({ cell: 0, across: true });
      const cells = layout.flatMap((berth, index) => berthCells(berth!, SHIPS[index], SIDE));
      expect(new Set(cells).size).toBe(14);
      layout.forEach((berth, index) => expect(fits(layout, index, berth!, SIDE)).toBe(true));
    }
  });
});
