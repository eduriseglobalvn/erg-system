import type { Hazard } from "@/features/games/climb/engine/climb-hazards";
import type { Platform } from "@/features/games/climb/engine/climb-physics";

export type PlatformArt = "ground" | "ledge-wide" | "ledge-lamp" | "ledge-mid" | "ledge-small" | "ledge-crack" | "bridge" | "summit";
/** `cracks`: breaks shortly after somebody steps on it, then grows back. */
export type LevelPlatform = Platform & { art: PlatformArt; cracks?: boolean };

export type MapId = "snow" | "desert";

export type ClimbMap = {
  id: MapId;
  /** The way up: index 0 is the ground, the last one is the finish. */
  path: readonly LevelPlatform[];
  /** Ledges beside the way, for the things that stand there. */
  side: readonly LevelPlatform[];
  hazards: readonly Hazard[];
  /** Hearts to pick up. */
  hearts: readonly { x: number; h: number }[];
};

export const PIXELS_PER_METER = 25;

const HALF: Record<PlatformArt, number> = { ground: 690, "ledge-wide": 180, "ledge-lamp": 150, "ledge-mid": 115, "ledge-small": 75, "ledge-crack": 75, bridge: 105, summit: 240 };

const at = (art: PlatformArt, x: number, h: number, more?: Pick<LevelPlatform, "move" | "cracks">): LevelPlatform => ({ art, x, h, half: HALF[art], ...more });

/** 100 m of snow in switchbacks: right, left, right, left, right, then the summit. */
const SNOW_MAP: ClimbMap = {
  id: "snow",
  path: [
    at("ground", 640, 0),
    at("ledge-lamp", 800, 130),
    at("ledge-mid", 1080, 260),
    at("ledge-mid", 850, 390),
    at("ledge-small", 620, 520),
    at("ledge-crack", 400, 650, { cracks: true }),
    at("ledge-lamp", 170, 780),
    at("ledge-mid", 430, 910),
    at("ledge-small", 650, 1040),
    at("ledge-small", 860, 1170),
    at("ledge-wide", 1080, 1300),
    at("ledge-mid", 830, 1430),
    at("bridge", 610, 1560, { move: { range: 50, period: 5 } }),
    at("ledge-crack", 390, 1690, { cracks: true }),
    at("ledge-mid", 170, 1820),
    at("ledge-small", 420, 1950),
    at("ledge-mid", 640, 2080),
    at("ledge-crack", 860, 2210, { cracks: true }),
    at("ledge-lamp", 1080, 2340),
    at("summit", 600, 2500),
  ],
  side: [at("ledge-small", 1200, 470), at("ledge-small", 80, 1560)],
  hazards: [
    { kind: "fence", x: 850, h: 390 },
    { kind: "thrower", x: 1200, h: 470, facing: -1 },
    { kind: "beam", x: 430, h: 910 },
    { kind: "saw", x: 755, h: 1080, to: { x: 755, h: 1330 }, period: 3.4 },
    { kind: "fence", x: 830, h: 1430 },
    { kind: "thrower", x: 80, h: 1560, facing: 1, phase: 1.6 },
    { kind: "saw", x: 300, h: 1870, to: { x: 300, h: 2110 }, period: 3 },
    { kind: "beam", x: 640, h: 2080, phase: 1 },
    { kind: "fence", x: 1080, h: 2340 },
  ],
  hearts: [
    { x: 400, h: 820 },
    { x: 390, h: 1860 },
  ],
};

/** 100 m of desert, mirrored: left first, with boulders that roll along the wide ledges. */
const DESERT_MAP: ClimbMap = {
  id: "desert",
  path: [
    at("ground", 640, 0),
    at("ledge-lamp", 330, 130),
    at("ledge-mid", 150, 260),
    at("ledge-wide", 440, 390),
    at("ledge-small", 720, 520),
    at("ledge-crack", 930, 650, { cracks: true }),
    at("ledge-mid", 1130, 780),
    at("ledge-mid", 880, 910),
    at("bridge", 640, 1040, { move: { range: 60, period: 5 } }),
    at("ledge-small", 400, 1170),
    at("ledge-lamp", 170, 1300),
    at("ledge-mid", 430, 1430),
    at("ledge-crack", 640, 1560, { cracks: true }),
    at("ledge-small", 850, 1690),
    at("ledge-wide", 1080, 1820),
    at("ledge-mid", 800, 1950),
    at("ledge-crack", 580, 2080, { cracks: true }),
    at("ledge-crack", 370, 2210, { cracks: true }),
    at("ledge-lamp", 170, 2340),
    at("summit", 660, 2500),
  ],
  side: [at("ledge-small", 80, 550), at("ledge-small", 1205, 1010), at("ledge-small", 1205, 2110)],
  hazards: [
    { kind: "boulder", x: 310, h: 428, to: { x: 575, h: 428 }, period: 4 },
    { kind: "thrower", x: 80, h: 550, facing: 1 },
    { kind: "beam", x: 880, h: 910 },
    { kind: "thrower", x: 1205, h: 1010, facing: -1, phase: 1.6 },
    { kind: "fence", x: 430, h: 1430 },
    { kind: "saw", x: 745, h: 1590, to: { x: 745, h: 1840 }, period: 3.2 },
    { kind: "boulder", x: 950, h: 1858, to: { x: 1210, h: 1858 }, period: 3.6 },
    { kind: "beam", x: 800, h: 1950, phase: 1 },
    { kind: "thrower", x: 1205, h: 2110, facing: -1 },
  ],
  hearts: [
    { x: 930, h: 820 },
    { x: 370, h: 2380 },
  ],
};

export const CLIMB_MAPS: Record<MapId, ClimbMap> = { snow: SNOW_MAP, desert: DESERT_MAP };
