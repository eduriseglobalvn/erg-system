// The cliff as the rules see it: where a hand holds, where it slips, where a fallen climber can hang on.
// terrain.json is read from the rendered cliff by scripts/game-art/swing/pack.py, so picture and rules cannot differ.
import terrain from "@/features/games/swing/assets/terrain.json";

/** Game pixels per meter of climbing; heights grow upwards from the sea. */
export const PIXELS_PER_METER = 80;
export const SUMMIT_METERS = 100;
export const WORLD = { width: terrain.width, bottom: terrain.bottom, top: terrain.top, tileHeight: terrain.tileHeight, tiles: terrain.tiles } as const;

export type Point = { x: number; h: number };
export type Surface = "grip" | "slick" | null;

const { cell } = terrain;
/** A hand this close to the edge of something still reaches it: chains and branches are thin. */
const FORGIVENESS = 18;

/** One row of cells per string, from the bottom up: a count and a letter per run (. air, g grip, s slick). */
const grid: readonly string[] = terrain.rows.map((row) => row.replace(/(\d+)([.gs])/g, (_, count: string, kind: string) => kind.repeat(Number(count))));

function cellAt(x: number, h: number): string {
  return grid[Math.floor((h - WORLD.bottom) / cell)]?.[Math.floor(x / cell)] ?? ".";
}

/** The point itself, then two rings of eight around it. */
const NEARBY = [[0, 0] as const, ...[0.5, 1].flatMap((ring) => Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4) * ring * FORGIVENESS, Math.sin((i * Math.PI) / 4) * ring * FORGIVENESS] as const))];

/** What a hand at this point would hold. Grip wins over slick, so an edge between the two is safe. */
export function surfaceAt(x: number, h: number): Surface {
  const around = NEARBY.map(([dx, dh]) => cellAt(x + dx, h + dh));
  if (around.includes("g")) return "grip";
  return around.includes("s") ? "slick" : null;
}

/** Places to hang with both hands, from the sea to the summit: launches and falls end on one of them. */
export const RESTS: readonly Point[] = terrain.rests;
/** The same places in the form climb-rounds.ts works with. */
export const REST_PATH: readonly { h: number }[] = RESTS.map(({ h }) => ({ h: h / PIXELS_PER_METER }));
