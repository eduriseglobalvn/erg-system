// The flat picture of the board, drawn once on a canvas: the 3D stage wears it as a texture, the 2D stage shows it as it is.
import { DISTRICTS, GROUPS, INK, SIDE, TILES, tileCell, type Tile } from "@/features/games/town/engine/town-board";

const FONT = '"Be Vietnam Pro", "Segoe UI", system-ui, sans-serif';

/** Words of a name on as few lines as fit the width. */
function wrap(context: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && context.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

function drawTile(context: CanvasRenderingContext2D, tile: Tile, x: number, y: number, cell: number) {
  const pad = cell * 0.035;
  const [left, top, size] = [x + pad, y + pad, cell - pad * 2];
  context.fillStyle = tile.kind === "plot" ? "#fffaf0" : tile.kind === "gate" ? "#ffe9a8" : "#eaf3ff";
  context.strokeStyle = INK;
  context.lineWidth = cell * 0.02;
  context.beginPath();
  context.roundRect(left, top, size, size, cell * 0.08);
  context.fill();
  context.stroke();

  context.textAlign = "center";
  context.textBaseline = "middle";
  const middle = x + cell / 2;
  if (tile.kind === "plot" && tile.group) {
    // The subject's colour band, as on a title deed.
    context.save();
    context.clip();
    context.fillStyle = GROUPS[tile.group].color;
    context.fillRect(left, top, size, size * 0.26);
    context.restore();
    context.stroke();
    context.fillStyle = "#ffffff";
    context.font = `800 ${cell * 0.125}px ${FONT}`;
    context.fillText(GROUPS[tile.group].name.toUpperCase(), middle, top + size * 0.14);
    context.fillStyle = INK;
    context.font = `800 ${cell * 0.16}px ${FONT}`;
    const lines = wrap(context, tile.name, size * 0.92);
    lines.forEach((line, index) => context.fillText(line, middle, top + size * 0.52 + (index - (lines.length - 1) / 2) * cell * 0.175));
    context.font = `700 ${cell * 0.14}px ${FONT}`;
    context.fillStyle = "#8a5a00";
    context.fillText(`${tile.price} xu`, middle, top + size * 0.87);
    return;
  }
  context.font = `${cell * 0.4}px ${FONT}`;
  context.fillText(tile.icon ?? "", middle, top + size * (tile.price ? 0.33 : 0.4));
  context.fillStyle = INK;
  context.font = `800 ${cell * 0.145}px ${FONT}`;
  context.fillText(tile.fee ? `${tile.name} −${tile.fee}` : tile.name, middle, top + size * (tile.price ? 0.68 : 0.8));
  if (!tile.price) return;
  context.font = `700 ${cell * 0.14}px ${FONT}`;
  context.fillStyle = "#8a5a00";
  context.fillText(`${tile.price} xu`, middle, top + size * 0.87);
}

/**
 * Paints the whole board on a square canvas of `size` pixels. `raised` is for the 3D board, seen from over the gate's
 * corner: nothing is painted between the squares, so each stands as its own slab, and the squares of the left and right
 * columns are turned a quarter so that every word reads from that corner.
 */
export function drawBoard(context: CanvasRenderingContext2D, size: number, grass: readonly [string, string] = ["#9bd98c", "#6fbf73"], raised = false) {
  const cell = size / SIDE;
  if (!raised) {
    context.fillStyle = "#f3e6c8";
    context.fillRect(0, 0, size, size);
  }

  // The school yard in the middle: grass, and a path from the gate corner.
  const yard = context.createLinearGradient(0, cell, 0, size - cell);
  yard.addColorStop(0, grass[0]);
  yard.addColorStop(1, grass[1]);
  context.fillStyle = yard;
  context.beginPath();
  context.roundRect(cell * 1.06, cell * 1.06, size - cell * 2.12, size - cell * 2.12, cell * 0.16);
  context.fill();
  context.strokeStyle = "rgba(255,255,255,.55)";
  context.lineWidth = cell * 0.05;
  context.setLineDash([cell * 0.18, cell * 0.12]);
  context.beginPath();
  context.ellipse(size / 2, size / 2, cell * 2.7, cell * 2.7, 0, 0, Math.PI * 2);
  context.stroke();
  context.setLineDash([]);

  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "rgba(255,255,255,.92)";
  context.font = `800 ${cell * 0.4}px ${FONT}`;
  context.fillText("PHỐ TRI THỨC", size / 2, size - cell * 2.05);
  // Each side of the yard is a district of the school, named along its row of squares.
  context.font = `800 ${cell * 0.2}px ${FONT}`;
  DISTRICTS.forEach((name, side) => {
    context.save();
    context.translate(size / 2, size / 2);
    context.rotate((side * Math.PI) / 2);
    context.translate(0, size / 2 - cell * 1.33);
    if (raised) context.rotate(-(side * Math.PI) / 2 - (side % 2 ? Math.PI / 2 : 0));
    context.fillText(name.toUpperCase(), 0, 0);
    context.restore();
  });

  TILES.forEach((tile, index) => {
    const { col, row } = tileCell(index);
    const upright = !raised || Math.floor(index / (SIDE - 1)) % 2 === 0;
    if (upright) return drawTile(context, tile, col * cell, row * cell, cell);
    context.save();
    context.translate((col + 0.5) * cell, (row + 0.5) * cell);
    context.rotate(-Math.PI / 2);
    drawTile(context, tile, -cell / 2, -cell / 2, cell);
    context.restore();
  });
}

/** Pips of a die face, as places on a 3 x 3 grid. */
export const PIPS: readonly (readonly number[])[] = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

export function drawDie(context: CanvasRenderingContext2D, value: number, x: number, y: number, size: number) {
  context.fillStyle = "#fffdf7";
  context.strokeStyle = INK;
  context.lineWidth = size * 0.05;
  context.beginPath();
  context.roundRect(x, y, size, size, size * 0.18);
  context.fill();
  context.stroke();
  context.fillStyle = value === 1 ? "#e2504c" : INK;
  for (const place of PIPS[value] ?? []) {
    context.beginPath();
    context.arc(x + size * (0.25 + (place % 3) * 0.25), y + size * (0.25 + Math.floor(place / 3) * 0.25), size * (value === 1 ? 0.13 : 0.09), 0, Math.PI * 2);
    context.fill();
  }
}
