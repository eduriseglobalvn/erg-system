// The beach as the server tells it, read for the screen. No rule is decided here: the server keeps where the crabs hide.
import type { DigData } from "@/features/games/game-types";

export const COVERED = -1;
export const FLAG = -2;
export const CRAB = 9;

/** Squares dug between two views of the same beach, each with its distance in squares from where the player dug. */
export function uncovered(before: DigData | null, now: DigData, origin: number): { cell: number; ring: number }[] {
  if (!before || before.level !== now.level || before.cells.length !== now.cells.length) return [];
  const { side } = now;
  return now.cells.flatMap((value, cell) => {
    if (value < 0 || before.cells[cell] >= 0) return [];
    const ring = origin < 0 ? 0 : Math.max(Math.abs((cell % side) - (origin % side)), Math.abs(Math.floor(cell / side) - Math.floor(origin / side)));
    return [{ cell, ring }];
  });
}

/** The square next to `cell` in the direction of an arrow key; the edge of the beach stops it. */
export function step(cell: number, dx: number, dy: number, side: number): number {
  const x = Math.min(side - 1, Math.max(0, (cell % side) + dx));
  const y = Math.min(side - 1, Math.max(0, Math.floor(cell / side) + dy));
  return y * side + x;
}

/** Crabs not found yet, by the player's own count: every flag and every crab dug up takes one off. */
export const crabsLeft = ({ crabs, cells }: DigData) => crabs - cells.filter((value) => value === FLAG || value === CRAB).length;

/** One square in words, for a screen reader. */
export function describeCell({ side, cells }: DigData, cell: number): string {
  const value = cells[cell];
  const what = value === COVERED ? "chưa đào" : value === FLAG ? "đã cắm cờ" : value === CRAB ? "cua kẹp" : value === 0 ? "trống, không có cua xung quanh" : `số ${value}, có ${value} con cua xung quanh`;
  return `Hàng ${Math.floor(cell / side) + 1}, cột ${(cell % side) + 1}: ${what}`;
}

/** What the last dig did, in one line; null when nothing was dug. */
export function describeChange(before: DigData | null, now: DigData): string | null {
  if (before && before.level < now.level) return `Bãi số ${now.level}: rộng hơn, nhiều cua hơn. Lần đào đầu luôn an toàn.`;
  const dug = uncovered(before, now, -1);
  if (dug.length === 0) return null;
  if (dug.some(({ cell }) => now.cells[cell] === CRAB)) return "Ối, cua kẹp! Mất điểm rồi, đọc kỹ con số nhé.";
  if (now.left === 0) return "Dọn sạch bãi cát! Thưởng lớn.";
  return dug.length > 1 ? `Cát lở ra ${dug.length} ô an toàn!` : "An toàn!";
}
