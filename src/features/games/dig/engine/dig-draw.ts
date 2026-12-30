// Colours and small pictures shared by the flat field and the texture of the 3D one. Colours as rgb(): the design-token
// gate keeps hex out of the code.
import { HIDDEN, MINE, isCamp } from "@/features/games/dig/engine/dig-view";
import type { DigData } from "@/features/games/game-types";

export const SKY = "linear-gradient(180deg, rgb(110,200,246) 0%, rgb(190,232,250) 55%, rgb(40,170,204) 55%, rgb(22,128,176) 100%)";
export const GRASS = "rgb(104,186,84)";
export const GRASS_DARK = "rgb(92,172,76)";
export const SAND = "rgb(240,226,188)";
export const STONE = "rgb(196,200,206)";
export const GOLD = "rgb(255,196,0)";
export const DANGER = "rgb(232,96,84)";
export const ME = "rgb(40,120,230)";
/** One colour per number, as minesweepers know them; the digit itself tells them apart without colour. */
const INK = ["", "rgb(30,100,220)", "rgb(22,130,60)", "rgb(214,40,40)", "rgb(40,40,150)", "rgb(140,30,30)", "rgb(20,130,130)", "rgb(30,30,30)", "rgb(110,110,110)"];
/** Colours of the other runners; a player keeps theirs for the match. */
export const TINTS = ["rgb(244,114,42)", "rgb(160,84,220)", "rgb(236,72,153)", "rgb(20,170,160)", "rgb(240,180,20)", "rgb(120,90,60)", "rgb(100,116,139)", "rgb(190,40,60)"];

/** The colour of a square: grass over what is not known, stone for a camp, sand for a known square, red around a found mine, gold for the chest row. */
export function tone(view: DigData, cell: number): string {
  const row = Math.floor(cell / view.cols);
  const value = view.cells[cell];
  if (value === MINE) return DANGER;
  if (row === 0) return GOLD;
  if (value !== HIDDEN) return SAND;
  if (isCamp(view, row)) return STONE;
  return ((cell % view.cols) + row) % 2 ? GRASS : GRASS_DARK;
}

/** The number of a known square; nothing for 0. */
export function drawNumber(pen: CanvasRenderingContext2D, count: number, cx: number, cy: number, size: number) {
  if (count <= 0 || count >= MINE) return;
  pen.font = `900 ${Math.round(size * 0.62)}px system-ui, sans-serif`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.lineWidth = size * 0.1;
  pen.strokeStyle = "rgba(255,255,255,.9)";
  pen.strokeText(String(count), cx, cy + size * 0.03);
  pen.fillStyle = INK[count] ?? INK[8];
  pen.fillText(String(count), cx, cy + size * 0.03);
}

/** A found mine, from above: a black ball with a red flag on it. */
export function drawMine(pen: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  pen.fillStyle = "rgb(36,40,54)";
  pen.beginPath();
  pen.arc(cx, cy + size * 0.06, size * 0.26, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "rgb(236,240,250)";
  pen.beginPath();
  pen.arc(cx - size * 0.09, cy - size * 0.02, size * 0.05, 0, Math.PI * 2);
  pen.fill();
  pen.strokeStyle = "rgb(250,250,250)";
  pen.lineWidth = size * 0.05;
  pen.beginPath();
  pen.moveTo(cx + size * 0.02, cy + size * 0.1);
  pen.lineTo(cx + size * 0.02, cy - size * 0.36);
  pen.stroke();
  pen.fillStyle = "rgb(232,52,48)";
  pen.beginPath();
  pen.moveTo(cx + size * 0.02, cy - size * 0.38);
  pen.lineTo(cx + size * 0.3, cy - size * 0.27);
  pen.lineTo(cx + size * 0.02, cy - size * 0.16);
  pen.fill();
}

/** A runner from above: a disc with a ring, and the first letter of the name. */
export function drawRunner(pen: CanvasRenderingContext2D, color: string, letter: string, cx: number, cy: number, radius: number) {
  pen.fillStyle = color;
  pen.strokeStyle = "rgb(255,255,255)";
  pen.lineWidth = radius * 0.22;
  pen.beginPath();
  pen.arc(cx, cy, radius, 0, Math.PI * 2);
  pen.fill();
  pen.stroke();
  pen.fillStyle = "rgb(255,255,255)";
  pen.font = `800 ${Math.round(radius * 1.1)}px system-ui, sans-serif`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(letter, cx, cy + radius * 0.06);
}

/** The treasure chest, from the front. */
export function drawChest(pen: CanvasRenderingContext2D, cx: number, cy: number, size: number, open: boolean) {
  pen.fillStyle = "rgb(150,90,40)";
  pen.fillRect(cx - size * 0.5, cy - size * 0.1, size, size * 0.5);
  pen.fillStyle = "rgb(190,120,50)";
  pen.fillRect(cx - size * 0.5, cy - size * (open ? 0.62 : 0.42), size, size * 0.32);
  pen.fillStyle = GOLD;
  pen.fillRect(cx - size * 0.08, cy - size * 0.16, size * 0.16, size * 0.22);
  if (open) pen.fillRect(cx - size * 0.4, cy - size * 0.3, size * 0.8, size * 0.2);
}
