// Placing the ships: which squares a ship takes, whether it fits, and a fleet at random. The server checks all of it again.

/** Lengths of the ships, in the order the server wants them (SeaEngine.SHIPS). */
export const SHIPS = [5, 4, 3, 2] as const;
export const SHIP_NAMES = ["Tàu sân bay", "Thiết giáp hạm", "Khu trục hạm", "Tàu ngầm"] as const;

/** First square of a ship, and whether it lies along the row (else down the column). */
export type Berth = { cell: number; across: boolean };
/** One place a ship; null while it is still in the dock. */
export type Layout = readonly (Berth | null)[];

export const EMPTY_LAYOUT: Layout = SHIPS.map(() => null);

/** The nearest berth that lies wholly inside the sea. */
export function inside({ cell, across }: Berth, size: number, side: number): Berth {
  const [col, row] = [cell % side, Math.floor(cell / side)];
  return { across, cell: (across ? row : Math.min(row, side - size)) * side + (across ? Math.min(col, side - size) : col) };
}

export const berthCells = ({ cell, across }: Berth, size: number, side: number): number[] => Array.from({ length: size }, (_, index) => cell + index * (across ? 1 : side));

/** Does ship `index` lie there without touching the squares of another ship? */
export function fits(layout: Layout, index: number, berth: Berth, side: number): boolean {
  const at = inside(berth, SHIPS[index], side);
  if (at.cell !== berth.cell) return false;
  const taken = new Set(layout.flatMap((other, no) => (other && no !== index ? berthCells(other, SHIPS[no], side) : [])));
  return berthCells(berth, SHIPS[index], side).every((cell) => !taken.has(cell));
}

/** The berth of ship `index` when it is held by its square `grip` and the pointer is over `cell`: it never leaves the sea. */
export function heldBerth(index: number, cell: number, grip: number, across: boolean, side: number): Berth {
  const [col, row] = [cell % side, Math.floor(cell / side)];
  const first = across ? row * side + Math.max(0, col - grip) : Math.max(0, row - grip) * side + col;
  return inside({ cell: first, across }, SHIPS[index], side);
}

/** Turned about its first square; pushed inwards at the edge. Null when another ship is in the way. */
export function turned(layout: Layout, index: number, side: number): Berth | null {
  const berth = layout[index];
  if (!berth) return null;
  const next = inside({ cell: berth.cell, across: !berth.across }, SHIPS[index], side);
  return fits(layout, index, next, side) ? next : null;
}

/** Every ship that has no place yet gets one at random; the others stay. */
export function randomLayout(side: number, from: Layout = EMPTY_LAYOUT, random: () => number = Math.random): Layout {
  const layout = [...from];
  SHIPS.forEach((_, index) => {
    while (!layout[index]) {
      const berth = { cell: Math.floor(random() * side * side), across: random() < 0.5 };
      if (fits(layout, index, berth, side)) layout[index] = berth;
    }
  });
  return layout;
}
