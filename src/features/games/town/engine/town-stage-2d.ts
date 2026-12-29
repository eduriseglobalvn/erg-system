// The board for machines without WebGL: the same photo, the PETs as pictures on discs, no walking.
import { INK, SEAT_COLORS } from "@/features/games/town/engine/town-board";
import { drawDie } from "@/features/games/town/engine/town-draw";
import { boardPhoto, type TownSeason } from "@/features/games/town/engine/town-season";
import { EMPTY_VIEW, type StageView, type TownStage } from "@/features/games/town/engine/town-stage";
import { frameBoard, houseSpot, type Insets, PHOTO, pieceSpot, project, tileSpot } from "@/features/games/town/engine/town-view";

const ROLL_MS = 500;
const HALF_SQUARE = 0.46;

export function startFlatTown(parent: HTMLElement, season: TownSeason = "garden"): TownStage {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Bàn cờ Phố Tri Thức");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%" });
  parent.append(canvas);

  let view: StageView = EMPTY_VIEW;
  let insets: Insets = { left: 0, top: 0, right: 0, bottom: 0 };
  let dice: readonly [number, number] | null = null;
  let timer = 0;
  let dead = false;

  const pictures = new Map<string, HTMLImageElement>();
  const picture = (url: string) => {
    let image = pictures.get(url);
    if (!image) {
      image = new Image();
      image.addEventListener("load", () => paint());
      image.src = url;
      pictures.set(url, image);
    }
    return image.complete && image.naturalWidth > 0 ? image : null;
  };

  function paint() {
    const context = canvas.getContext("2d");
    if (!context || dead) return;
    const ratio = Math.min(window.devicePixelRatio, 1.5);
    const [width, height] = [Math.max(1, parent.clientWidth), Math.max(1, parent.clientHeight)];
    [canvas.width, canvas.height] = [Math.round(width * ratio), Math.round(height * ratio)];
    context.scale(ratio, ratio);
    const frame = frameBoard(width, height, insets);
    const board = picture(boardPhoto(season));
    if (board) context.drawImage(board, frame.x0 - PHOTO.x * frame.scale, frame.y0 - PHOTO.y * frame.scale, PHOTO.x * 2 * frame.scale, PHOTO.y * 2 * frame.scale);

    for (const [key, { seat, level }] of Object.entries(view.plots)) {
      const tile = Number(key);
      const spot = tileSpot(tile);
      context.strokeStyle = context.fillStyle = SEAT_COLORS[seat % SEAT_COLORS.length];
      context.beginPath();
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const { x, y } = project({ ...spot, x: spot.x + dx * HALF_SQUARE, z: spot.z + dz * HALF_SQUARE }, frame);
        context.lineTo(x, y);
      }
      context.closePath();
      const house = project(houseSpot(tile), frame);
      context.lineWidth = house.size * 0.06;
      context.stroke();
      // A little house in the owner's colour, with how far it is built.
      const [size, x, y] = [house.size * 0.5, house.x, house.y];
      context.beginPath();
      context.moveTo(x - size * 0.65, y - size * 0.55);
      context.lineTo(x, y - size * 1.15);
      context.lineTo(x + size * 0.65, y - size * 0.55);
      context.lineTo(x + size * 0.5, y - size * 0.55);
      context.lineTo(x + size * 0.5, y);
      context.lineTo(x - size * 0.5, y);
      context.lineTo(x - size * 0.5, y - size * 0.55);
      context.closePath();
      context.fill();
      context.strokeStyle = "white";
      context.lineWidth = 1.5;
      context.stroke();
      context.fillStyle = "white";
      context.font = `700 ${size * 0.55}px sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(String(level), x, y - size * 0.32);
    }

    for (const token of view.tokens) {
      const here = view.tokens.filter(({ pos }) => pos === token.pos);
      const { x, y, size } = project(pieceSpot(token.pos, here.indexOf(token), here.length), frame);
      context.globalAlpha = token.away ? 0.45 : 1;
      context.fillStyle = SEAT_COLORS[token.seat % SEAT_COLORS.length];
      context.strokeStyle = token.me ? "white" : INK;
      context.lineWidth = token.me ? 3 : 1.5;
      context.beginPath();
      context.ellipse(x, y, size * 0.32, size * 0.22, 0, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      const pet = picture(`${import.meta.env.BASE_URL}pets3d/${token.pet.species}.webp`);
      if (pet) context.drawImage(pet, x - size * 0.6, y - size * 1.06, size * 1.2, size * 1.2);
      context.globalAlpha = 1;
    }
    if (dice) {
      const spot = project({ x: 1.45, y: 0.4, z: 3.1 }, frame);
      const size = spot.size * 0.5;
      dice.forEach((value, index) => drawDie(context, value, spot.x + (index - 1) * size * 1.2, spot.y - size / 2, size));
    }
  }

  const observer = new ResizeObserver(paint);
  observer.observe(parent);
  paint();

  return {
    kind: "2d",
    setView: (next) => {
      view = next;
      paint();
    },
    setInsets: (next) => {
      insets = next;
      paint();
    },
    roll: (next) => {
      dice = next;
      paint();
      return new Promise((resolve) => {
        timer = window.setTimeout(resolve, ROLL_MS);
      });
    },
    pay: () => {},
    destroy: () => {
      dead = true;
      window.clearTimeout(timer);
      observer.disconnect();
      canvas.remove();
    },
  };
}
