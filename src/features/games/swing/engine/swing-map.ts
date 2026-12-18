// The cliff as the rules see it: where a hand holds, where it slips, where a fallen climber can hang on.
// It never ends: chunks drawn by scripts/game-art/swing/world.py are stacked in an order picked from a seed,
// and terrain.json is read from those same pictures by pack.py, so picture and rules cannot differ.
import terrain from "@/features/games/swing/assets/terrain.json";

/** Game pixels per meter of climbing; heights grow upwards from the sea. */
export const PIXELS_PER_METER = 80;
export const CHUNK = { width: terrain.width, height: terrain.chunkHeight, bottom: terrain.bottom, count: terrain.chunks.length } as const;

export type Point = { x: number; h: number };
export type Surface = "grip" | "slick" | null;
export type Tier = "base" | "easy" | "medium" | "hard";

const { cell } = terrain;
/** A hand this close to the edge of something still reaches it: chains and branches are thin. */
const FORGIVENESS = 18;

/** Per chunk, one row of cells per string from the bottom up: a count and a letter per run (. air, g grip, s slick). */
const grids: readonly (readonly string[])[] = terrain.chunks.map((chunk) => chunk.rows.map((row) => row.replace(/(\d+)([.gs])/g, (_, count: string, kind: string) => kind.repeat(Number(count)))));
const byTier = (tier: Tier) => terrain.chunks.flatMap((chunk, i) => (chunk.tier === tier ? [i] : []));
const TIERS = { base: byTier("base"), easy: byTier("easy"), medium: byTier("medium"), hard: byTier("hard") };

/** The holds every chunk has at the same places along its bottom and top edge, so any chunk can follow any other. */
export const SEAMS: readonly Point[] = [48, 1552].flatMap((h) => [500, 1200, 1900].map((x) => ({ x, h })));

/** What one chunk has at a point measured from its own bottom edge, without any forgiveness. */
export function chunkSurfaceAt(chunk: number, x: number, hInChunk: number): Surface {
  const kind = grids[chunk][Math.floor(hInChunk / cell)]?.[Math.floor(x / cell)];
  return kind === "g" ? "grip" : kind === "s" ? "slick" : null;
}

/** Which kind of chunk starts this many meters up: easy low down, mostly hard high up. */
export function tierFor(bottomMeters: number, roll: number): Tier {
  if (bottomMeters < 60) return "easy";
  if (bottomMeters < 140) return roll < 0.5 ? "easy" : "medium";
  if (bottomMeters < 240) return roll < 0.5 ? "medium" : "hard";
  return roll < 0.6 ? "hard" : "medium";
}

/** The point itself, then two rings of eight around it. */
const NEARBY = [[0, 0] as const, ...[0.5, 1].flatMap((ring) => Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4) * ring * FORGIVENESS, Math.sin((i * Math.PI) / 4) * ring * FORGIVENESS] as const))];

/** A surface as a hand feels it: grip anywhere within FORGIVENESS wins, then slick. */
export function forgiving(cellAt: (x: number, h: number) => Surface): (x: number, h: number) => Surface {
  return (x, h) => {
    const around = NEARBY.map(([dx, dh]) => cellAt(x + dx, h + dh));
    if (around.includes("grip")) return "grip";
    return around.includes("slick") ? "slick" : null;
  };
}

export interface Cliff {
  readonly seed: number;
  /** Which chunk of terrain.json is the k-th from the sea. */
  chunkAt(k: number): number;
  /** What a hand at this point would hold. Grip wins over slick, so an edge between the two is safe. */
  surfaceAt(x: number, h: number): Surface;
  /** Places to hang with both hands, from the sea up to at least height h; launches and falls end on one of them. */
  restsUpTo(h: number): readonly Point[];
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createCliff(seed: number): Cliff {
  const next = mulberry32(seed);
  // Chunk k uses the k-th number, so asking for a chunk high up first gives the same answer as climbing to it.
  const chunks: number[] = [TIERS.base[0]];
  const rests: Point[] = [];
  let restedChunks = 0;

  function chunkAt(k: number): number {
    while (chunks.length <= k) {
      const roll = next();
      const k2 = chunks.length;
      const choices = TIERS[tierFor((CHUNK.bottom + k2 * CHUNK.height) / PIXELS_PER_METER, roll)];
      let pick = choices[Math.floor(((roll * 7919) % 1) * choices.length)];
      if (pick === chunks[k2 - 1]) pick = choices[(choices.indexOf(pick) + 1) % choices.length];
      chunks.push(pick);
    }
    return chunks[k];
  }

  function cellAt(x: number, h: number): Surface {
    const k = Math.floor((h - CHUNK.bottom) / CHUNK.height);
    return k < 0 ? null : chunkSurfaceAt(chunkAt(k), x, h - CHUNK.bottom - k * CHUNK.height);
  }

  return {
    seed,
    chunkAt,
    surfaceAt: forgiving(cellAt),
    restsUpTo: (h) => {
      while (CHUNK.bottom + restedChunks * CHUNK.height <= h) {
        const base = CHUNK.bottom + restedChunks * CHUNK.height;
        for (const rest of terrain.chunks[chunkAt(restedChunks)].rests) rests.push({ x: rest.x, h: rest.h + base });
        restedChunks += 1;
      }
      return rests;
    },
  };
}
