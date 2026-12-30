// The board as the server tells it, read for the screen. No rule is decided here: the server checks every move.
import type { DigData } from "@/features/games/game-types";

/** No square there: the board has a gap. */
export const HOLE = -2;
/** A square without a mine: it shows how many mines touch it. */
export const FREE = -1;
export const MINE = 9;
/** A mine that cannot be moved. */
export const LOCKED = 10;

export const isMine = (value: number) => value >= MINE;

/** How many of the eight squares around one hold a mine. */
export function around(cells: readonly number[], side: number, cell: number): number {
  const [x, y] = [cell % side, Math.floor(cell / side)];
  let count = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const [nx, ny] = [x + dx, y + dy];
      if ((dx !== 0 || dy !== 0) && nx >= 0 && ny >= 0 && nx < side && ny < side && isMine(cells[ny * side + nx])) count += 1;
    }
  }
  return count;
}

/** The squares as they would stand if the mine in hand were put down on `over`; as they are when that is no move. */
export function preview(cells: readonly number[], held: number, over: number): readonly number[] {
  if (held < 0 || over < 0 || cells[held] !== MINE || cells[over] !== FREE) return cells;
  const next = cells.slice();
  next[held] = FREE;
  next[over] = MINE;
  return next;
}

/** The next square in the direction of an arrow key, over any gap; where it stood when there is none. */
export function step(cells: readonly number[], side: number, cell: number, dx: number, dy: number): number {
  let [x, y] = [(cell % side) + dx, Math.floor(cell / side) + dy];
  while (x >= 0 && y >= 0 && x < side && y < side) {
    if (cells[y * side + x] !== HOLE) return y * side + x;
    [x, y] = [x + dx, y + dy];
  }
  return cell;
}

/** The square nearest the middle of the board, where the cursor starts. */
export function middle(cells: readonly number[], side: number): number {
  const centre = (side - 1) / 2;
  let best = 0;
  let near = Infinity;
  cells.forEach((value, cell) => {
    const far = Math.abs((cell % side) - centre) + Math.abs(Math.floor(cell / side) - centre);
    if (value !== HOLE && far < near) [best, near] = [cell, far];
  });
  return best;
}

/** One square in words, for a screen reader. */
export function describeCell({ side, cells }: DigData, cell: number): string {
  const value = cells[cell];
  const count = around(cells, side, cell);
  const what = value === HOLE ? "không có ô" : value === LOCKED ? "một quả mìn bị khoá" : value === MINE ? "một quả mìn" : count === 0 ? "ô trống" : count === 1 ? "số 1, đúng rồi" : `số ${count}, còn sai`;
  return `Hàng ${Math.floor(cell / side) + 1}, cột ${(cell % side) + 1}: ${what}`;
}

export const HINT_NOTE = "Gợi ý: bấm quả mìn đang sáng, rồi bấm ô có khung vàng.";

/** What changed since the last view, in one line; null when nothing worth saying did. */
export function describeChange(before: DigData | null, now: DigData): string | null {
  if (before && before.level < now.level) return `Màn ${now.level}.${now.cells.includes(LOCKED) ? " Quả mìn có ổ khoá thì không dời được." : " Dời mìn để mọi con số đều là 1."}`;
  if (!before) return null;
  if (!before.hint && now.hint) return HINT_NOTE;
  if (before.cells.every((value, cell) => value === now.cells[cell])) return null;
  if (now.done) return `Xong màn ${now.level}! Được ${now.gained} điểm.`;
  if (now.hint) return HINT_NOTE;
  if (now.wrong < before.wrong) return `Tốt lắm! Còn ${now.wrong} ô chưa về 1.`;
  if (now.wrong > before.wrong) return `Ô sai nhiều hơn rồi: còn ${now.wrong} ô chưa về 1.`;
  return `Còn ${now.wrong} ô chưa về 1.`;
}
