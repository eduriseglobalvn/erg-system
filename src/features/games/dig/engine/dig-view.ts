// What the screen works out from the field the server tells: where a step leads, what a square is, what to say.
import type { DigData } from "@/features/games/game-types";

export const HIDDEN = -1;
export const MINE = 9;

type Shape = Pick<DigData, "cols" | "rows" | "campEvery">;

/** A camp is a row without mines: the shore, every few rows from it, and the row of the chest. A blast throws back to one. */
export const isCamp = (view: Shape, row: number) => row === 0 || (view.rows - 1 - row) % view.campEvery === 0;

/** The square one step from where the player stands; -1 when that is off the field. Up is towards the chest. */
export function beside(view: Pick<DigData, "cols" | "rows" | "at">, dx: number, dy: number): number {
  const [x, y] = [(view.at % view.cols) + dx, Math.floor(view.at / view.cols) + dy];
  return x < 0 || y < 0 || x >= view.cols || y >= view.rows ? -1 : y * view.cols + x;
}

/** Whether a square is one step from the player, side by side. */
export const isNext = (view: Pick<DigData, "cols" | "at">, cell: number) =>
  Math.abs((cell % view.cols) - (view.at % view.cols)) + Math.abs(Math.floor(cell / view.cols) - Math.floor(view.at / view.cols)) === 1;

const say = (view: DigData, cell: number) => {
  const value = view.cells[cell];
  if (cell < 0 || value === undefined) return "hết bãi";
  if (value === MINE) return "có mìn";
  if (value === HIDDEN) return isCamp(view, Math.floor(cell / view.cols)) ? "trại an toàn" : "chưa biết";
  return value === 0 ? "an toàn, số 0" : `an toàn, số ${value}`;
};

/** For a screen reader: the number under the player and what lies on each side. */
export function describeSpot(view: DigData): string {
  const under = view.cells[view.at] ?? 0;
  const row = view.rows - Math.floor(view.at / view.cols);
  return `Hàng ${row} trên ${view.rows}. Ô bạn đứng ghi số ${under}. Phía trước: ${say(view, beside(view, 0, -1))}. Trái: ${say(view, beside(view, -1, 0))}. Phải: ${say(view, beside(view, 1, 0))}. Phía sau: ${say(view, beside(view, 0, 1))}.`;
}

/** What to tell the player when the field changes; null when a plain step needs no words. */
export function describeChange(before: DigData, after: DigData): string | null {
  if (after.level !== before.level) return `Bãi ${after.level}. Chạy tới rương kho báu!`;
  if (after.done && !before.done) return `Mở được rương! Về thứ ${after.place}, được ${after.gained} điểm.`;
  if (after.blasts > before.blasts) return "Bùm! Bạn đạp trúng mìn và văng về trại. Quả mìn đó đã được cắm cờ.";
  if (after.used > before.used) return "Máy dò đã soi các ô quanh bạn.";
  const [was, now] = [Math.floor(before.at / before.cols), Math.floor(after.at / after.cols)];
  if (now < was && isCamp(after, now)) return "Tới trại an toàn. Nếu nổ, bạn sẽ quay về đây.";
  const under = after.cells[after.at] ?? 0;
  if (after.at !== before.at && under > 0) return `Ô này ghi ${under}: có ${under} quả mìn nằm sát bên.`;
  return null;
}
