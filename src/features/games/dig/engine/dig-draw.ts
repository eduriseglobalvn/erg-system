// What stands on a square, drawn on a 2D canvas: used as it is by the flat board and as a texture by the 3D one.

/** Ink of the numbers. The digit itself says the number; the colour only helps: 1 is right, the others are still wrong. */
const RIGHT_INK = "rgb(18,128,62)";
const WRONG_INK = "rgb(196,36,40)";
/** A square by what it shows: nothing or a mine, a 1, a number above 1, a mine that cannot be moved. */
export const PLAIN = "rgb(232,237,244)";
export const RIGHT = "rgb(176,232,188)";
export const WRONG = "rgb(255,188,178)";
export const STEEL = "rgb(112,124,146)";
export const GOLD = "rgb(255,196,0)";
export const SKY = "linear-gradient(rgb(118,204,246), rgb(196,236,252) 55%, rgb(42,167,201) 56%, rgb(24,132,172))";

type Pen = CanvasRenderingContext2D;

export const tone = (count: number, locked: boolean) => (locked ? STEEL : count === 1 ? RIGHT : count > 1 ? WRONG : PLAIN);

/** The number of a square, centred in a square of `size`; nothing for 0. */
export function drawNumber(pen: Pen, count: number, cx: number, cy: number, size: number) {
  if (count < 1) return;
  pen.font = `900 ${Math.round(size * 0.62)}px Nunito, "Segoe UI", system-ui, sans-serif`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.lineJoin = "round";
  pen.lineWidth = size * 0.1;
  pen.strokeStyle = "rgba(255,255,255,.92)";
  pen.strokeText(String(count), cx, cy + size * 0.03);
  pen.fillStyle = count === 1 ? RIGHT_INK : WRONG_INK;
  pen.fillText(String(count), cx, cy + size * 0.03);
}

/** A round mine with its cap, fuse and a spark, for the flat board. */
export function drawMine(pen: Pen, cx: number, cy: number, size: number) {
  const r = size * 0.27;
  pen.fillStyle = "rgb(96,104,120)";
  pen.fillRect(cx - r * 0.3, cy - r * 1.32, r * 0.6, r * 0.5);
  pen.strokeStyle = "rgb(150,112,62)";
  pen.lineWidth = size * 0.04;
  pen.beginPath();
  pen.moveTo(cx, cy - r * 1.3);
  pen.quadraticCurveTo(cx + r * 0.5, cy - r * 1.8, cx + r * 0.85, cy - r * 1.45);
  pen.stroke();
  pen.fillStyle = "rgb(255,150,30)";
  pen.beginPath();
  pen.arc(cx + r * 0.9, cy - r * 1.42, r * 0.2, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "rgb(36,40,52)";
  pen.beginPath();
  pen.arc(cx, cy + r * 0.08, r, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "rgba(255,255,255,.75)";
  pen.beginPath();
  pen.arc(cx - r * 0.38, cy - r * 0.3, r * 0.2, 0, Math.PI * 2);
  pen.fill();
}

/** A small padlock in the corner of the square of a mine that cannot be moved. */
export function drawLock(pen: Pen, cx: number, cy: number, size: number) {
  const [x, y, w] = [cx + size * 0.2, cy + size * 0.2, size * 0.2];
  pen.strokeStyle = "white";
  pen.lineWidth = size * 0.035;
  pen.beginPath();
  pen.arc(x + w / 2, y, w * 0.32, Math.PI, 0);
  pen.stroke();
  pen.fillStyle = GOLD;
  pen.fillRect(x, y, w, w * 0.8);
}

/** A hint: a golden frame around the square the mine should go to, or a golden ring under the mine that should move. */
export function drawHint(pen: Pen, target: boolean, cx: number, cy: number, size: number) {
  pen.strokeStyle = GOLD;
  pen.lineWidth = size * 0.08;
  if (target) {
    pen.setLineDash([size * 0.16, size * 0.1]);
    pen.strokeRect(cx - size * 0.38, cy - size * 0.38, size * 0.76, size * 0.76);
    pen.setLineDash([]);
  } else {
    pen.beginPath();
    pen.arc(cx, cy, size * 0.4, 0, Math.PI * 2);
    pen.stroke();
  }
}
