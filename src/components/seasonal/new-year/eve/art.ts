/* The show's pictures (river, boat, pots) and the font of the sparks. It can start without them and take them when they arrive. */
import { loadDecoded } from "../shared/motion";
import { art } from "../thuyen/art";
import type { Point } from "./show";
import { isPhone } from "./stage";

export const EVE_FONT = '"Be Vietnam Pro", sans-serif';

export type EveArt = { phone: boolean; bg: HTMLImageElement; boat: string; pots: string[] };

const cache: Partial<Record<"wide" | "phone", Promise<EveArt>>> = {};
const ready: Partial<Record<"wide" | "phone", EveArt>> = {};
const screenKey = () => (isPhone(window.innerWidth, window.innerHeight) ? "phone" : "wide");

/** The art for this screen if it is already here. */
export const peekEveArt = () => ready[screenKey()] ?? null;

async function load(phone: boolean): Promise<EveArt> {
  const boat = art("boat", phone);
  const pots = [1, 2, 3, 4, 5, 6].map((n) => art(`pot${n}`, phone));
  const [bg] = await Promise.all([
    loadDecoded(art("river-eve", phone)),
    ...[boat, ...pots].map(loadDecoded),
    // A missing font only changes the shape of the sparks.
    document.fonts?.load(`700 100px ${EVE_FONT}`, "2027 ĐINH MÙI").catch(() => undefined),
  ]);
  return { phone, bg, boat, pots };
}

/** Cached, so a host may fetch ahead and the scene gets it at once. A failure is retried next time. */
export function loadEveArt(): Promise<EveArt> {
  const key = screenKey();
  return (cache[key] ??= load(key === "phone").then(
    (art) => (ready[key] = art),
    (error: unknown) => {
      delete cache[key];
      throw error;
    },
  ));
}

/** The pixels of some words, as points around their centre: at most `budget` of them. */
export function textPoints(lines: string[], maxW: number, maxH: number, budget: number) {
  const canvas = document.createElement("canvas");
  const x = canvas.getContext("2d", { willReadFrequently: true })!;
  let size = 200;
  x.font = `700 ${size}px ${EVE_FONT}`;
  const widest = Math.max(...lines.map((l) => x.measureText(l).width));
  const fit = Math.min(maxW / widest, maxH / size);
  size = Math.floor(size * fit);
  const lh = size * 1.36;
  const w = Math.ceil(widest * fit) + 20;
  const h = Math.ceil(lh * lines.length + size * 0.2);
  canvas.width = w;
  canvas.height = h;
  x.font = `700 ${size}px ${EVE_FONT}`;
  x.textAlign = "center";
  x.fillStyle = "white";
  lines.forEach((l, i) => x.fillText(l, w / 2, size * 1.14 + i * lh));
  const d = x.getImageData(0, 0, w, h).data;
  let step = 3;
  let points: Point[];
  do {
    points = [];
    for (let y = 0, row = 0; y < h; y += step, row++) {
      for (let px = ((row % 2) * step) / 2; px < w; px += step) {
        if (d[(Math.floor(y) * w + Math.floor(px)) * 4 + 3]! > 128) points.push([px - w / 2, y - h / 2]);
      }
    }
    step += 0.25;
  } while (points.length > budget);
  return { points, canvas, w, h, step };
}
