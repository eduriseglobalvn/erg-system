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
  /** A crate: its planks and its frame. */
  crate: string;
  crateEdge: string;
  rim: string;
  /** Around the board: the middle and the far edge. */
  ground: readonly [string, string];
};

export const THEMES: readonly PopTheme[] = [
  { name: "Bãi biển", floor: ["#f6e2b3", "#eed49b"], seam: "rgba(150,110,50,.16)", wall: "#8fa3b8", wallLight: "#c2d0de", wallDark: "#62768c", crate: "#d9a05b", crateEdge: "#9a6628", rim: "#c98f4e", ground: ["#3fc1e8", "#1671b8"] },
  { name: "Xứ băng", floor: ["#e8f6ff", "#d3ecfb"], seam: "rgba(60,120,170,.16)", wall: "#7fc4ee", wallLight: "#d6f1ff", wallDark: "#4a90c2", crate: "#f5fbff", crateEdge: "#9cc7e2", rim: "#a9dcf7", ground: ["#4f8fd6", "#1b3f86"] },
  { name: "Rừng xanh", floor: ["#bfe58f", "#aedb7c"], seam: "rgba(60,110,30,.18)", wall: "#4f9a57", wallLight: "#8fd08e", wallDark: "#2f6e3c", crate: "#c58b52", crateEdge: "#7d5226", rim: "#7a5a36", ground: ["#3fb8a0", "#17695f"] },
  { name: "Làng đá", floor: ["#e3dccf", "#d4cbbb"], seam: "rgba(90,80,60,.18)", wall: "#c9785a", wallLight: "#e9a88c", wallDark: "#96503a", crate: "#e6c36a", crateEdge: "#a8842c", rim: "#8d8676", ground: ["#5aa6e0", "#22508f"] },
];

export const themeNo = (round: number) => ((round % THEMES.length) + THEMES.length) % THEMES.length;

const WATER = "#3fb6ff";
const INK = "#143a66";
export const ITEM_PIXELS = 64;
/** The things that lift a power; a star and a gem are drawn by each board itself. */
export const POWER_ITEMS = ["MORE", "REACH", "FAST"] as const satisfies readonly PopItem[];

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
