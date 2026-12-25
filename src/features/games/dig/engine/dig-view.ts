// The beach as the server tells it, read for the screen. No rule is decided here: the server checks every move.
import type { DigData } from "@/features/games/game-types";

/** A square of plain sand, where a crab may stand. */
export const PLAIN = -1;
export const CRAB = 9;

/** How many of the eight squares around one hold a crab right now. */
export function around({ side, cells }: DigData, cell: number): number {
  const [x, y] = [cell % side, Math.floor(cell / side)];
  let count = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const [nx, ny] = [x + dx, y + dy];
      if ((dx !== 0 || dy !== 0) && nx >= 0 && ny >= 0 && nx < side && ny < side && cells[ny * side + nx] === CRAB) count += 1;
    }
  }
  return count;
}

/** The square next to `cell` in the direction of an arrow key; the edge of the beach stops it. */
export function step(cell: number, dx: number, dy: number, side: number): number {
  const x = Math.min(side - 1, Math.max(0, (cell % side) + dx));
  const y = Math.min(side - 1, Math.max(0, Math.floor(cell / side) + dy));
  return y * side + x;
}

/** One square in words, for a screen reader. */
export function describeCell(view: DigData, cell: number): string {
  const value = view.cells[cell];
  const have = around(view, cell);
  const what = value === CRAB ? "một con cua" : value === PLAIN ? "cát trống" : `số ${value}, đang có ${have} con cua kề bên, ${have === value ? "đã khớp" : "chưa khớp"}`;
  return `Hàng ${Math.floor(cell / view.side) + 1}, cột ${(cell % view.side) + 1}: ${what}`;
}

/** What the last move did, in one line; null when no crab moved. */
export function describeChange(before: DigData | null, now: DigData): string | null {
  if (before && before.level < now.level) return `Bãi số ${now.level}: rộng hơn, nhiều cua hơn.`;
  if (!before || before.cells.every((value, cell) => value === now.cells[cell])) return null;
  if (now.done) return "Mọi con số đều khớp! Thưởng lớn.";
  if (now.matched > before.matched) return `Hay lắm! Đã khớp ${now.matched}/${now.numbers} số.`;
  if (now.matched < before.matched) return `Lệch mất rồi: còn khớp ${now.matched}/${now.numbers} số.`;
  return `Đang khớp ${now.matched}/${now.numbers} số.`;
}
