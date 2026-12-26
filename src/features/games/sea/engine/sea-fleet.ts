// Placing the ships: which squares a ship takes, whether it fits, and a fleet at random. The server checks all of it again.

/** Every length a ship can have, longest first; each level uses some of them. */
export const SHIPS = [5, 4, 3, 2] as const;
export const SHIP_NAMES: Record<number, string> = { 5: "Tàu sân bay", 4: "Thiết giáp hạm", 3: "Khu trục hạm", 2: "Tàu ngầm" };

/** The sea of a level: how wide it is, the lengths of its ships in the order the server wants them, and where no ship can lie. */
export type Water = { level: number; side: number; sizes: readonly number[]; rocks: readonly number[] };
/** First square of a ship, and whether it lies along the row (else down the column). */
export type Berth = { cell: number; across: boolean };
/** One place a ship; null while it is still in the dock. */
export type Layout = readonly (Berth | null)[];

export const emptyLayout = ({ sizes }: Water): Layout => sizes.map(() => null);

/** The nearest berth that lies wholly inside the sea. */
export function inside({ cell, across }: Berth, size: number, side: number): Berth {
  const [col, row] = [cell % side, Math.floor(cell / side)];
  return { across, cell: (across ? row : Math.min(row, side - size)) * side + (across ? Math.min(col, side - size) : col) };
}

export const berthCells = ({ cell, across }: Berth, size: number, side: number): number[] => Array.from({ length: size }, (_, index) => cell + index * (across ? 1 : side));

/** Does ship `index` lie there without touching a rock or the squares of another ship? */
export function fits(layout: Layout, index: number, berth: Berth, { side, sizes, rocks }: Water): boolean {
  if (inside(berth, sizes[index], side).cell !== berth.cell) return false;
  const taken = new Set([...rocks, ...layout.flatMap((other, no) => (other && no !== index ? berthCells(other, sizes[no], side) : []))]);
  return berthCells(berth, sizes[index], side).every((cell) => !taken.has(cell));
}

/** The berth of ship `index` when it is held by its square `grip` and the pointer is over `cell`: it never leaves the sea. */
export function heldBerth(index: number, cell: number, grip: number, across: boolean, { side, sizes }: Water): Berth {
  const [col, row] = [cell % side, Math.floor(cell / side)];
  const first = across ? row * side + Math.max(0, col - grip) : Math.max(0, row - grip) * side + col;
  return inside({ cell: first, across }, sizes[index], side);
}

/** Turned about its first square; pushed inwards at the edge. Null when something is in the way. */
export function turned(layout: Layout, index: number, water: Water): Berth | null {
  const berth = layout[index];
  if (!berth) return null;
  const next = inside({ cell: berth.cell, across: !berth.across }, water.sizes[index], water.side);
  return fits(layout, index, next, water) ? next : null;
}

const TRIES = 2000;

/** Every ship that has no place yet gets one at random; the others stay, unless they leave no room for the rest. */
export function randomLayout(water: Water, from: Layout = emptyLayout(water), random: () => number = Math.random): Layout {
  const layout = [...from];
  let tries = 0;
  for (let index = 0; index < layout.length; index++) {
    while (!layout[index]) {
      if (++tries > TRIES) return randomLayout(water, emptyLayout(water), random);
      const berth = { cell: Math.floor(random() * water.side ** 2), across: random() < 0.5 };
      if (fits(layout, index, berth, water)) layout[index] = berth;
    }
  }
  return layout;
}
