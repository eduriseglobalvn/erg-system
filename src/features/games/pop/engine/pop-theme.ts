// The looks of a maze, one per round in turn, and the pictures of what a crate leaves behind. Colours only: the rules
// are the same on every map. Drawn in code, shared by the 3D board and the flat one.
import type { PopItem } from "@/features/games/pop/engine/pop-model";

export type PopTheme = {
  name: string;
  /** The two tiles of the floor and the line between rows. */
  floor: readonly [string, string];
  seam: string;
  /** A block that never breaks: its face, its lit edge and its dark edge. */
  wall: string;
  wallLight: string;
  wallDark: string;
  /** Crates come in these colours, mixed over the board. */
  crates: readonly string[];
  rim: string;
  /** Around the board: the middle and the far edge. */
  ground: readonly [string, string];
};

export const THEMES: readonly PopTheme[] = [
  { name: "Bãi biển", floor: ["#fff0b8", "#ffe08a"], seam: "rgba(170,120,40,.14)", wall: "#2bb3a3", wallLight: "#7fe3d4", wallDark: "#1b8478", crates: ["#ff7a59", "#ffc233", "#4db5ff", "#ff8fc7"], rim: "#f2b56b", ground: ["#46c8f0", "#1878c4"] },
  { name: "Xứ băng", floor: ["#f2fbff", "#d6efff"], seam: "rgba(60,120,170,.14)", wall: "#5aa9e6", wallLight: "#b5dcff", wallDark: "#3a7fc0", crates: ["#ffffff", "#9fdcff", "#ffc4e6", "#c9b8ff"], rim: "#a9dcf7", ground: ["#5c9be0", "#1f4690"] },
  { name: "Rừng xanh", floor: ["#d4f5a2", "#b6e680"], seam: "rgba(60,110,30,.16)", wall: "#2f9e5b", wallLight: "#7fd89b", wallDark: "#1f7341", crates: ["#ffb347", "#ff7a59", "#f7e06a", "#d79a5c"], rim: "#8a6238", ground: ["#44c0a6", "#187064"] },
  { name: "Làng đá", floor: ["#f6ecd8", "#e6d6b8"], seam: "rgba(90,80,60,.16)", wall: "#c46f4c", wallLight: "#f0a688", wallDark: "#964e34", crates: ["#ffcf5a", "#7fd1ae", "#ff9a7a", "#9ec5ff"], rim: "#9a917f", ground: ["#62acea", "#245698"] },
];

/** The colour of the crate on a square: always the same there, so the two boards and every player agree. */
export const crateColor = (theme: PopTheme, cell: number) => theme.crates[(cell * 7 + Math.floor(cell / 3)) % theme.crates.length];

export const themeNo = (round: number) => ((round % THEMES.length) + THEMES.length) % THEMES.length;

const WATER = "#3fb6ff";
const INK = "#143a66";
export const ITEM_PIXELS = 64;
/** The things that lift a power; a star is drawn by each board itself. */
export const POWER_ITEMS = ["MORE", "REACH", "FAST"] as const satisfies readonly PopItem[];

const GOLD = "#ffc933";
const GOLD_DARK = "#b9770e";

/** A golden chest seen from one side: a dark frame, a lid line and a big question mark. */
export function chestArt(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = ITEM_PIXELS;
  canvas.height = ITEM_PIXELS;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0, ITEM_PIXELS, ITEM_PIXELS);
  ctx.strokeStyle = GOLD_DARK;
  ctx.lineWidth = 7;
  ctx.strokeRect(3, 3, 58, 58);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(3, 20);
  ctx.lineTo(61, 20);
  ctx.stroke();
  ctx.font = "900 40px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = INK;
  ctx.fillText("?", 32, 42);
  return canvas;
}

const arts = new Map<PopItem, HTMLCanvasElement>();

/** A round badge with the picture of a power: a balloon (one more), a cross of water (longer splash), a flash (quicker). */
export function itemArt(item: (typeof POWER_ITEMS)[number]): HTMLCanvasElement {
  const known = arts.get(item);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = ITEM_PIXELS;
  canvas.height = ITEM_PIXELS;
  const ctx = canvas.getContext("2d");
  arts.set(item, canvas);
  if (!ctx) return canvas;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.fillStyle = item === "MORE" ? "#ffffff" : item === "REACH" ? "#ffe9a8" : "#d9ffd2";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(32, 32, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (item === "MORE") {
    ctx.fillStyle = WATER;
    ctx.beginPath();
    ctx.ellipse(32, 29, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(28, 48);
    ctx.lineTo(32, 43);
    ctx.lineTo(36, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(27, 23, 3, 5, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === "REACH") {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(32, 12);
    ctx.lineTo(32, 52);
    ctx.moveTo(12, 32);
    ctx.lineTo(52, 32);
    ctx.stroke();
    ctx.strokeStyle = WATER;
    ctx.lineWidth = 8;
    ctx.stroke();
  } else {
    ctx.fillStyle = "#ffcf33";
    ctx.beginPath();
    ctx.moveTo(37, 9);
    ctx.lineTo(19, 35);
    ctx.lineTo(30, 35);
    ctx.lineTo(26, 55);
    ctx.lineTo(45, 27);
    ctx.lineTo(34, 27);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  return canvas;
}
