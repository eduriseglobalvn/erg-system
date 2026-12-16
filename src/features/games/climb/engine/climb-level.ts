import type { Hazard } from "@/features/games/climb/engine/climb-hazards";
import type { Platform } from "@/features/games/climb/engine/climb-physics";

export type PlatformArt = "ground" | "ledge-wide" | "ledge-lamp" | "ledge-mid" | "ledge-small" | "ledge-ice" | "bridge" | "summit";
/** `cracks`: breaks shortly after somebody steps on it, then grows back. */
export type LevelPlatform = Platform & { art: PlatformArt; cracks?: boolean };

export type ClimbMap = {
  /** The way up: index 0 is the ground, the last one is the finish. */
  path: readonly LevelPlatform[];
  /** Ledges beside the way, for the things that stand there. */
  side: readonly LevelPlatform[];
  hazards: readonly Hazard[];
  /** Hearts to pick up. */
  hearts: readonly { x: number; h: number }[];
};

export const PIXELS_PER_METER = 25;

const HALF: Record<PlatformArt, number> = { ground: 690, "ledge-wide": 180, "ledge-lamp": 150, "ledge-mid": 115, "ledge-small": 75, "ledge-ice": 75, bridge: 105, summit: 240 };

const at = (art: PlatformArt, x: number, h: number, more?: Pick<LevelPlatform, "move" | "cracks">): LevelPlatform => ({ art, x, h, half: HALF[art], ...more });

/** 100 m of snow in switchbacks: right, left, right, left, right, then the summit. */
export const SNOW_MAP: ClimbMap = {
  path: [
    at("ground", 640, 0),
    at("ledge-lamp", 800, 130),
    at("ledge-mid", 1080, 260),
    at("ledge-mid", 850, 390),
    at("ledge-small", 620, 520),
    at("ledge-ice", 400, 650, { cracks: true }),
    at("ledge-lamp", 170, 780),
    at("ledge-mid", 430, 910),
    at("ledge-small", 650, 1040),
    at("ledge-small", 860, 1170),
    at("ledge-wide", 1080, 1300),
    at("ledge-mid", 830, 1430),
    at("bridge", 610, 1560, { move: { range: 50, period: 5 } }),
    at("ledge-ice", 390, 1690, { cracks: true }),
    at("ledge-mid", 170, 1820),
    at("ledge-small", 420, 1950),
    at("ledge-mid", 640, 2080),
    at("ledge-ice", 860, 2210, { cracks: true }),
    at("ledge-lamp", 1080, 2340),
    at("summit", 600, 2500),
  ],
  side: [at("ledge-small", 1200, 470), at("ledge-small", 80, 1560)],
  hazards: [
    { kind: "fence", x: 850, h: 390 },
    { kind: "snowman", x: 1200, h: 470, facing: -1 },
    { kind: "laser", x: 430, h: 910 },
    { kind: "saw", x: 755, h: 1080, to: { x: 755, h: 1330 }, period: 3.4 },
    { kind: "fence", x: 830, h: 1430 },
    { kind: "snowman", x: 80, h: 1560, facing: 1, phase: 1.6 },
    { kind: "saw", x: 300, h: 1870, to: { x: 300, h: 2110 }, period: 3 },
    { kind: "laser", x: 640, h: 2080, phase: 1 },
    { kind: "fence", x: 1080, h: 2340 },
  ],
  hearts: [
    { x: 400, h: 820 },
    { x: 390, h: 1860 },
  ],
};
