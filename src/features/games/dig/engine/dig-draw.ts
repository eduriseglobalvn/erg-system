// What stands on a square, drawn on a 2D canvas: used as it is by the flat beach and as a texture by the 3D one.
import { CRAB } from "@/features/games/dig/engine/dig-view";

/** Ink of the numbers 1 to 8. The digit itself says the number; the colour only helps. */
const INKS = ["", "rgb(18,87,179)", "rgb(31,122,54)", "rgb(192,38,45)", "rgb(106,31,160)", "rgb(184,74,0)", "rgb(0,114,127)", "rgb(55,66,77)", "rgb(163,20,88)"];
export const SAND = ["rgb(252,226,160)", "rgb(244,212,138)"] as const;
/** A number square: plain while its count is off, green once it is met. */
export const STONE = "rgb(236,240,244)";
export const MET = "rgb(172,228,176)";
export const WET = ["rgb(196,158,102)", "rgb(186,148,94)"] as const;
export const SKY = "linear-gradient(rgb(127,212,245), rgb(201,240,251) 55%, rgb(42,167,201) 56%, rgb(28,143,179))";

type Pen = CanvasRenderingContext2D;

export function drawCrab(pen: Pen, cx: number, cy: number, size: number) {
  const r = size * 0.24;
  pen.lineWidth = size * 0.05;
  pen.strokeStyle = "rgb(142,27,27)";
  pen.fillStyle = "rgb(229,72,63)";
  for (const side of [-1, 1]) {
    // A claw on its arm, and three legs.
    pen.beginPath();
    pen.moveTo(cx + side * r * 0.8, cy);
    pen.lineTo(cx + side * r * 1.45, cy - r * 0.75);
    pen.stroke();
    pen.beginPath();
    pen.arc(cx + side * r * 1.45, cy - r * 0.95, r * 0.42, 0, Math.PI * 2);
    pen.fill();
    for (const leg of [0.15, 0.5, 0.85]) {
      pen.beginPath();
      pen.moveTo(cx + side * r * 0.8, cy + r * leg * 0.6);
      pen.lineTo(cx + side * r * 1.5, cy + r * (0.35 + leg * 0.7));
      pen.stroke();
    }
  }
  pen.beginPath();
  pen.ellipse(cx, cy + r * 0.1, r, r * 0.72, 0, 0, Math.PI * 2);
  pen.fill();
  for (const side of [-1, 1]) {
    pen.fillStyle = "white";
    pen.beginPath();
    pen.arc(cx + side * r * 0.38, cy - r * 0.5, r * 0.24, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = "rgb(32,36,44)";
    pen.beginPath();
    pen.arc(cx + side * r * 0.38, cy - r * 0.5, r * 0.11, 0, Math.PI * 2);
    pen.fill();
  }
}

/** The digit of a number square; under it how many crabs are around when that is not yet the number, a tick when it is. */
export function drawFace(pen: Pen, value: number, cx: number, cy: number, size: number, have = value) {
  if (value === CRAB) return drawCrab(pen, cx, cy, size);
  if (value < 0 || value > 8) return;
  pen.font = `900 ${Math.round(size * 0.54)}px Nunito, "Segoe UI", system-ui, sans-serif`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.lineJoin = "round";
  pen.lineWidth = size * 0.09;
  pen.strokeStyle = "rgba(255,255,255,.9)";
  pen.strokeText(String(value), cx, cy - size * 0.07);
  pen.fillStyle = INKS[value] || INKS[7];
  pen.fillText(String(value), cx, cy - size * 0.07);
  if (have === value) {
    // Met: a tick in a green disc, so the colour of the square is not the only sign.
    pen.fillStyle = "rgb(24,128,56)";
    pen.beginPath();
    pen.arc(cx + size * 0.28, cy - size * 0.28, size * 0.13, 0, Math.PI * 2);
    pen.fill();
    pen.strokeStyle = "white";
    pen.lineWidth = size * 0.04;
    pen.beginPath();
    pen.moveTo(cx + size * 0.22, cy - size * 0.28);
    pen.lineTo(cx + size * 0.265, cy - size * 0.235);
    pen.lineTo(cx + size * 0.345, cy - size * 0.325);
    pen.stroke();
  } else {
    pen.font = `800 ${Math.round(size * 0.2)}px Nunito, "Segoe UI", system-ui, sans-serif`;
    pen.fillStyle = "rgb(55,66,77)";
    pen.fillText(`có ${have}`, cx, cy + size * 0.31);
  }
}
