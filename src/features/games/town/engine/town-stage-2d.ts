// The plain board for machines without WebGL: the same picture, pieces as discs, no animation.
import { INK, SEAT_COLORS, SIDE, TILES, tileCell } from "@/features/games/town/engine/town-board";
import { drawBoard, drawDie } from "@/features/games/town/engine/town-draw";
import { EMPTY_VIEW, seatOffset, type StageView, type TownStage } from "@/features/games/town/engine/town-stage";

const BOARD_PIXELS = 1350;
const ROLL_MS = 500;

export function startFlatTown(parent: HTMLElement): TownStage {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Bàn cờ Phố Tri Thức");
  Object.assign(canvas.style, { position: "absolute", inset: "0", margin: "auto", maxWidth: "100%", maxHeight: "calc(100% - 150px)", aspectRatio: "1", borderRadius: "16px" });
  parent.append(canvas);
  const board = document.createElement("canvas");
  board.width = board.height = BOARD_PIXELS;
  drawBoard(board.getContext("2d")!, BOARD_PIXELS);

  let view: StageView = EMPTY_VIEW;
  let dice: readonly [number, number] | null = null;
  let timer = 0;

  const paint = () => {
    // Room above and below for what the game writes over the board.
    const size = Math.max(200, Math.round(Math.min(parent.clientWidth, parent.clientHeight - 150) * Math.min(window.devicePixelRatio, 1.5)));
    if (canvas.width !== size) canvas.width = canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) return;
    const cell = size / SIDE;
    context.drawImage(board, 0, 0, size, size);
    for (const [tile, { seat, level }] of Object.entries(view.plots)) {
      const { col, row } = tileCell(Number(tile));
      // A little house in the owner's colour, at the corner of the plot.
      const [x, y, house] = [col * cell + cell * 0.74, row * cell + cell * 0.3, cell * 0.2];
      context.fillStyle = SEAT_COLORS[seat % SEAT_COLORS.length];
      context.strokeStyle = INK;
      context.lineWidth = cell * 0.02;
      context.beginPath();
      context.moveTo(x - house * 0.1, y + house * 0.5);
      context.lineTo(x + house * 0.5, y);
      context.lineTo(x + house * 1.1, y + house * 0.5);
      context.lineTo(x + house, y + house * 0.5);
      context.lineTo(x + house, y + house * 1.1);
      context.lineTo(x, y + house * 1.1);
      context.lineTo(x, y + house * 0.5);
      context.closePath();
      context.fill();
      context.stroke();
      // How far it is built, as a number on the house.
      context.fillStyle = "white";
      context.font = `800 ${house * 0.6}px sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(String(level), x + house * 0.5, y + house * 0.78);
    }
    for (const token of view.tokens) {
      const { col, row } = tileCell(token.pos % TILES.length);
      const { dx, dz } = seatOffset(token.seat);
      context.globalAlpha = token.away ? 0.45 : 1;
      context.fillStyle = SEAT_COLORS[token.seat % SEAT_COLORS.length];
      const turn = token.id === view.active;
      context.strokeStyle = token.me ? "white" : INK;
      context.lineWidth = cell * (token.me ? 0.05 : 0.025);
      context.beginPath();
      context.arc((col + 0.5 + dx) * cell, (row + 0.55 + dz) * cell, cell * (turn ? 0.16 : 0.12), 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.globalAlpha = 1;
    }
    if (dice) dice.forEach((value, index) => drawDie(context, value, size / 2 + (index - 1) * cell * 0.6 + cell * 0.05, size / 2 - cell * 0.25, cell * 0.5));
  };

  const observer = new ResizeObserver(paint);
  observer.observe(parent);
  paint();

  return {
    kind: "2d",
    setView: (next) => {
      view = next;
      paint();
    },
    roll: (next) => {
      dice = next;
      paint();
      return new Promise((resolve) => {
        timer = window.setTimeout(resolve, ROLL_MS);
      });
    },
    destroy: () => {
      window.clearTimeout(timer);
      observer.disconnect();
      canvas.remove();
    },
  };
}
