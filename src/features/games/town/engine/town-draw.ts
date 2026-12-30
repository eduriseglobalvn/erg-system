// The little painted by hand: a die, for its faces in 3D and as it is on the flat board, and the rounded box it and the signs stand in.
import { INK } from "@/features/games/town/engine/town-board";

/** Pips of a die face, as places on a 3 x 3 grid. */
export const PIPS: readonly (readonly number[])[] = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

/** Path of a rounded box; `roundRect` of the canvas is missing on the iPhones of some students (iOS 15). */
export function roundedBox(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

export function drawDie(context: CanvasRenderingContext2D, value: number, x: number, y: number, size: number) {
  context.fillStyle = "#fffdf7";
  context.strokeStyle = INK;
  context.lineWidth = size * 0.05;
  roundedBox(context, x, y, size, size, size * 0.18);
  context.fill();
  context.stroke();
  context.fillStyle = value === 1 ? "#e2504c" : INK;
  for (const place of PIPS[value] ?? []) {
    context.beginPath();
    context.arc(x + size * (0.25 + (place % 3) * 0.25), y + size * (0.25 + Math.floor(place / 3) * 0.25), size * (value === 1 ? 0.13 : 0.09), 0, Math.PI * 2);
    context.fill();
  }
}
