import type { CrackTiming, Hazard } from "@/features/games/climb/engine/climb-hazards";
import { CLIMB, type Platform } from "@/features/games/climb/engine/climb-physics";

export type PlatformArt = "ground" | "ledge-wide" | "ledge-lamp" | "ledge-mid" | "ledge-small" | "ledge-crack" | "ledge-bounce" | "ledge-belt" | "bridge" | "summit";
/** `cracks`: breaks shortly after somebody steps on it, then grows back. */
export type LevelPlatform = Platform & { art: PlatformArt; cracks?: boolean };

export type MapId = "snow" | "desert" | "forest" | "ice" | "storm" | "cloud" | "mushroom" | "factory" | "waterfall" | "seabed" | "thunder" | "clock";

export type ClimbMap = {
  id: MapId;
  /** The way up: index 0 is the ground, the last one is the finish. */
  path: readonly LevelPlatform[];
  /** Ledges beside the way, for the things that stand there. */
  side: readonly LevelPlatform[];
  hazards: readonly Hazard[];
  /** Hearts to pick up. */
  hearts: readonly { x: number; h: number }[];
  /** Every ledge but the ground and the summit is ice. */
  slippery?: boolean;
  /** Gusts push the climbers sideways. */
  wind?: boolean;
  /** How long the cracked ledges of this map hold and stay away, when not the usual. */
  crack?: CrackTiming;
  /** Share of the usual pull, under water: jumps reach as high but carry further. */
  gravity?: number;
};

export const PIXELS_PER_METER = 25;

const HALF: Record<PlatformArt, number> = { ground: 860, "ledge-wide": 180, "ledge-lamp": 150, "ledge-mid": 115, "ledge-small": 75, "ledge-crack": 75, "ledge-bounce": 75, "ledge-belt": 150, bridge: 105, summit: 240 };

/** Pixels per second of a conveyor: a third of a run. */
const BELT = 140;

const at = (art: PlatformArt, x: number, h: number, more?: Pick<LevelPlatform, "move" | "cracks" | "bouncy" | "belt">): LevelPlatform => ({ art, x, h, half: HALF[art], ...more });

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

/** 100 m of forest. The logs hang from the rocks of a higher ledge. */
const FOREST_MAP: ClimbMap = {
  id: "forest",
  path: [
    at("ground", 640, 0),
    at("ledge-mid", 780, 130),
    at("ledge-lamp", 1080, 260),
    at("ledge-small", 850, 390),
    at("ledge-mid", 620, 520),
    at("ledge-crack", 400, 650, { cracks: true }),
    at("ledge-small", 180, 780),
    at("ledge-crack", 400, 910, { cracks: true }),
    at("ledge-wide", 680, 1040),
    at("ledge-small", 920, 1170),
    at("ledge-mid", 1130, 1300),
    at("ledge-small", 900, 1430),
    at("bridge", 670, 1560, { move: { range: 60, period: 5 } }),
    at("ledge-mid", 430, 1690),
    at("ledge-lamp", 170, 1820),
    at("ledge-crack", 400, 1950, { cracks: true }),
    at("ledge-small", 620, 2080),
    at("ledge-mid", 850, 2210),
    at("ledge-small", 1090, 2340),
    at("summit", 620, 2500),
  ],
  side: [at("ledge-small", 1205, 490), at("ledge-small", 80, 1010), at("ledge-small", 1205, 2010)],
  hazards: [
    { kind: "log", x: 905, h: 1015, length: 555, swing: 0.4, period: 4.4 },
    { kind: "thrower", x: 1205, h: 490, facing: -1 },
    { kind: "fence", x: 620, h: 520 },
    { kind: "thrower", x: 80, h: 1010, facing: 1, phase: 1.6 },
    { kind: "beam", x: 680, h: 1040 },
    { kind: "log", x: 870, h: 2010, length: 500, swing: 0.45, period: 4 },
    { kind: "fence", x: 430, h: 1690 },
    { kind: "thrower", x: 1205, h: 2010, facing: -1 },
    { kind: "beam", x: 850, h: 2210, phase: 1 },
  ],
  hearts: [
    { x: 400, h: 1090 },
    { x: 400, h: 2130 },
  ],
};

/** 100 m of ice cave: every ledge is slippery, and icicles fall on the ledges they hang over. */
const ICE_MAP: ClimbMap = {
  id: "ice",
  slippery: true,
  path: [
    at("ground", 640, 0),
    at("ledge-mid", 470, 130),
    at("ledge-lamp", 200, 260),
    at("ledge-wide", 480, 390),
    at("ledge-small", 760, 520),
    at("ledge-mid", 990, 650),
    at("ledge-crack", 1150, 780, { cracks: true }),
    at("ledge-mid", 900, 910),
    at("ledge-wide", 620, 1040),
    at("ledge-small", 380, 1170),
    at("ledge-lamp", 170, 1300),
    at("ledge-mid", 420, 1430),
    at("bridge", 650, 1560, { move: { range: 50, period: 5 } }),
    at("ledge-mid", 880, 1690),
    at("ledge-wide", 1100, 1820),
    at("ledge-crack", 860, 1950, { cracks: true }),
    at("ledge-mid", 630, 2080),
    at("ledge-small", 410, 2210),
    at("ledge-lamp", 180, 2340),
    at("summit", 640, 2500),
  ],
  side: [at("ledge-small", 80, 560), at("ledge-small", 1205, 1500)],
  hazards: [
    { kind: "icicle", x: 480, h: 690, drop: 208 },
    { kind: "thrower", x: 80, h: 560, facing: 1 },
    { kind: "beam", x: 900, h: 910 },
    { kind: "icicle", x: 560, h: 1340, drop: 208 },
    { kind: "icicle", x: 690, h: 1340, drop: 208, phase: 0.7 },
    { kind: "fence", x: 170, h: 1300 },
    { kind: "icicle", x: 420, h: 1730, drop: 208, phase: 1.1 },
    { kind: "thrower", x: 1205, h: 1500, facing: -1, phase: 1.6 },
    { kind: "beam", x: 880, h: 1690, phase: 1 },
    { kind: "fence", x: 1180, h: 1820 },
    { kind: "icicle", x: 1040, h: 2120, drop: 208, phase: 0.4 },
    { kind: "icicle", x: 630, h: 2380, drop: 208, phase: 1.5 },
  ],
  hearts: [
    { x: 1150, h: 950 },
    { x: 860, h: 2120 },
  ],
};

/** 100 m of sandstorm: one long stair to the right and one back, in gusts that push off the small ledges. Tumbleweeds roll on the wide ones. */
const STORM_MAP: ClimbMap = {
  id: "storm",
  wind: true,
  path: [
    at("ground", 640, 0),
    at("ledge-lamp", 430, 130),
    at("ledge-mid", 220, 260),
    at("ledge-wide", 170, 390),
    at("ledge-small", 290, 520),
    at("ledge-mid", 400, 650),
    at("ledge-crack", 510, 780, { cracks: true }),
    at("ledge-small", 610, 910),
    at("ledge-wide", 730, 1040),
    at("ledge-small", 850, 1170),
    at("ledge-mid", 950, 1300),
    at("ledge-crack", 1040, 1430, { cracks: true }),
    at("ledge-lamp", 1120, 1560),
    at("ledge-mid", 960, 1690),
    at("bridge", 780, 1820, { move: { range: 50, period: 5 } }),
    at("ledge-wide", 590, 1950),
    at("ledge-crack", 420, 2080, { cracks: true }),
    at("ledge-small", 280, 2210),
    at("ledge-lamp", 170, 2340),
    at("summit", 560, 2500),
  ],
  side: [at("ledge-small", 1205, 600), at("ledge-small", 80, 1300), at("ledge-small", 1205, 2080)],
  hazards: [
    { kind: "boulder", x: 110, h: 428, to: { x: 235, h: 428 }, period: 3.6 },
    { kind: "thrower", x: 1205, h: 600, facing: -1 },
    { kind: "fence", x: 400, h: 650 },
    { kind: "boulder", x: 670, h: 1078, to: { x: 795, h: 1078 }, period: 3.2 },
    { kind: "thrower", x: 80, h: 1300, facing: 1, phase: 1.6 },
    { kind: "beam", x: 1120, h: 1560 },
    { kind: "fence", x: 960, h: 1690 },
    { kind: "boulder", x: 530, h: 1988, to: { x: 655, h: 1988 }, period: 3 },
    { kind: "thrower", x: 1205, h: 2080, facing: -1 },
    { kind: "beam", x: 170, h: 2340, phase: 1 },
  ],
  hearts: [
    { x: 510, h: 950 },
    { x: 420, h: 2250 },
  ],
};

/** 100 m of sky islands in three towers, with clouds between them: the white ones melt under the feet, the pink ones throw upwards. Birds cross the gaps. */
const CLOUD_MAP: ClimbMap = {
  id: "cloud",
  crack: { holds: 1.5, gone: 2.5 },
  path: [
    at("ground", 640, 0),
    at("ledge-mid", 440, 130),
    at("ledge-small", 300, 260),
    at("ledge-crack", 400, 390, { cracks: true }),
    at("ledge-small", 290, 520),
    at("ledge-crack", 390, 650, { cracks: true }),
    at("ledge-lamp", 280, 780),
    at("ledge-crack", 480, 910, { cracks: true }),
    at("ledge-bounce", 680, 1040, { bouncy: true }),
    at("ledge-small", 880, 1170),
    at("ledge-mid", 980, 1300),
    at("ledge-crack", 880, 1430, { cracks: true }),
    at("ledge-wide", 1000, 1560),
    at("bridge", 800, 1690, { move: { range: 50, period: 5 } }),
    at("ledge-bounce", 640, 1820, { bouncy: true }),
    at("ledge-crack", 520, 1950, { cracks: true }),
    at("ledge-small", 700, 2080),
    at("ledge-mid", 600, 2210),
    at("ledge-lamp", 500, 2340),
    at("summit", 640, 2500),
  ],
  side: [at("ledge-small", 80, 520), at("ledge-small", 1205, 1300), at("ledge-small", 80, 2080)],
  hazards: [
    { kind: "thrower", x: 80, h: 520, facing: 1 },
    { kind: "fence", x: 280, h: 780 },
    { kind: "saw", x: 380, h: 1060, to: { x: 590, h: 1060 }, period: 3.6 },
    { kind: "beam", x: 980, h: 1300 },
    { kind: "thrower", x: 1205, h: 1300, facing: -1, phase: 1.6 },
    { kind: "fence", x: 1040, h: 1560 },
    { kind: "saw", x: 740, h: 1840, to: { x: 960, h: 1840 }, period: 3.4 },
    { kind: "saw", x: 490, h: 2100, to: { x: 570, h: 2100 }, period: 2.6 },
    { kind: "thrower", x: 80, h: 2080, facing: 1 },
    { kind: "fence", x: 500, h: 2340 },
  ],
  hearts: [
    { x: 390, h: 820 },
    { x: 880, h: 1600 },
  ],
};

/** 100 m of giant mushrooms: a ladder that snakes right, then left. Pink caps throw upwards, puffballs make dizzy. */
const MUSHROOM_MAP: ClimbMap = {
  id: "mushroom",
  path: [
    at("ground", 640, 0),
    at("ledge-lamp", 820, 130),
    at("ledge-mid", 700, 260),
    at("ledge-mid", 950, 390),
    at("ledge-small", 790, 520),
    at("ledge-bounce", 980, 650, { bouncy: true }),
    at("ledge-mid", 760, 780),
    at("ledge-wide", 900, 910),
    at("ledge-crack", 630, 1040, { cracks: true }),
    at("ledge-mid", 740, 1170),
    at("ledge-small", 450, 1300),
    at("ledge-lamp", 580, 1430),
    at("ledge-bounce", 320, 1560, { bouncy: true }),
    at("ledge-mid", 490, 1690),
    at("ledge-small", 290, 1820),
    at("ledge-mid", 520, 1950),
    at("ledge-crack", 380, 2080, { cracks: true }),
    at("ledge-wide", 650, 2210),
    at("ledge-mid", 540, 2340),
    at("summit", 640, 2500),
  ],
  side: [at("ledge-small", 1205, 560), at("ledge-small", 80, 1200), at("ledge-small", 1205, 1900)],
  hazards: [
    { kind: "spore", x: 950, h: 390 },
    { kind: "thrower", x: 1205, h: 560, facing: -1 },
    { kind: "fence", x: 760, h: 780 },
    { kind: "spore", x: 940, h: 910, phase: 1.5 },
    { kind: "thrower", x: 80, h: 1200, facing: 1, phase: 1.6 },
    { kind: "fence", x: 580, h: 1430 },
    { kind: "spore", x: 490, h: 1690, phase: 0.8 },
    { kind: "thrower", x: 1205, h: 1900, facing: -1 },
    { kind: "beam", x: 520, h: 1950, phase: 1 },
    { kind: "spore", x: 610, h: 2210, phase: 2.2 },
  ],
  hearts: [
    { x: 630, h: 1210 },
    { x: 380, h: 2250 },
  ],
};

/** 100 m of toy factory: shafts straight up at the walls and conveyors across the hall between them, some with the way, some against it. Pistons pound on the belts. */
const FACTORY_MAP: ClimbMap = {
  id: "factory",
  path: [
    at("ground", 640, 0),
    at("ledge-mid", 860, 130),
    at("ledge-lamp", 1080, 260),
    at("ledge-small", 1000, 390),
    at("ledge-mid", 1090, 520),
    at("ledge-belt", 820, 650, { belt: -BELT }),
    at("ledge-belt", 500, 780, { belt: BELT }),
    at("ledge-wide", 190, 910),
    at("ledge-small", 280, 1040),
    at("ledge-mid", 180, 1170),
    at("ledge-small", 270, 1300),
    at("ledge-belt", 520, 1430, { belt: BELT }),
    at("ledge-mid", 790, 1560),
    at("ledge-belt", 1040, 1690, { belt: -BELT }),
    at("ledge-small", 1130, 1820),
    at("ledge-crack", 1040, 1950, { cracks: true }),
    at("ledge-lamp", 1120, 2080),
    at("ledge-belt", 860, 2210, { belt: -BELT }),
    at("ledge-mid", 620, 2340),
    at("summit", 560, 2500),
  ],
  side: [at("ledge-small", 80, 420), at("ledge-small", 1205, 1240), at("ledge-small", 80, 1960)],
  hazards: [
    { kind: "thrower", x: 80, h: 420, facing: 1 },
    { kind: "fence", x: 1090, h: 520 },
    { kind: "saw", x: 840, h: 688, to: { x: 840, h: 900 }, period: 3 },
    { kind: "beam", x: 180, h: 1170 },
    { kind: "thrower", x: 1205, h: 1240, facing: -1, phase: 1.6 },
    { kind: "saw", x: 520, h: 1468, to: { x: 520, h: 1680 }, period: 2.8 },
    { kind: "fence", x: 790, h: 1560 },
    { kind: "thrower", x: 80, h: 1960, facing: 1 },
    { kind: "beam", x: 1120, h: 2080, phase: 1 },
    { kind: "saw", x: 880, h: 2248, to: { x: 880, h: 2450 }, period: 2.6 },
  ],
  hearts: [
    { x: 280, h: 1210 },
    { x: 1040, h: 2120 },
  ],
};

/** 100 m up a waterfall: geysers on the ledges wash climbers off, logs drift along the wide pools. */
const WATERFALL_MAP: ClimbMap = {
  id: "waterfall",
  path: [
    at("ground", 640, 0),
    at("ledge-mid", 830, 130),
    at("ledge-wide", 1060, 260),
    at("ledge-small", 840, 390),
    at("ledge-crack", 620, 520, { cracks: true }),
    at("ledge-lamp", 400, 650),
    at("ledge-wide", 170, 780),
    at("ledge-small", 400, 910),
    at("ledge-mid", 620, 1040),
    at("bridge", 850, 1170, { move: { range: 60, period: 5 } }),
    at("ledge-small", 1080, 1300),
    at("ledge-wide", 860, 1430),
    at("ledge-crack", 640, 1560, { cracks: true }),
    at("ledge-mid", 420, 1690),
    at("ledge-lamp", 180, 1820),
    at("ledge-small", 400, 1950),
    at("ledge-wide", 630, 2080),
    at("ledge-crack", 860, 2210, { cracks: true }),
    at("ledge-mid", 1080, 2340),
    at("summit", 620, 2500),
  ],
  side: [at("ledge-small", 80, 520), at("ledge-small", 1205, 1100), at("ledge-small", 80, 1960)],
  hazards: [
    { kind: "stream", x: 1100, h: 260 },
    { kind: "thrower", x: 80, h: 520, facing: 1 },
    { kind: "boulder", x: 110, h: 818, to: { x: 230, h: 818 }, period: 3.6 },
    { kind: "stream", x: 620, h: 1040, phase: 1.2 },
    { kind: "thrower", x: 1205, h: 1100, facing: -1, phase: 1.6 },
    { kind: "boulder", x: 800, h: 1468, to: { x: 920, h: 1468 }, period: 3.2 },
    { kind: "stream", x: 420, h: 1690, phase: 0.6 },
    { kind: "thrower", x: 80, h: 1960, facing: 1 },
    { kind: "boulder", x: 570, h: 2118, to: { x: 690, h: 2118 }, period: 3 },
    { kind: "stream", x: 1080, h: 2340, phase: 2 },
  ],
  hearts: [
    { x: 400, h: 950 },
    { x: 860, h: 2250 },
  ],
};

/** 100 m of seabed: everything floats, so jumps hang long. Bubbles throw upwards, jellyfish bob in the gaps, vents boil. */
const SEABED_MAP: ClimbMap = {
  id: "seabed",
  gravity: 0.6,
  path: [
    at("ground", 640, 0),
    at("ledge-lamp", 450, 130),
    at("ledge-mid", 230, 260),
    at("ledge-bounce", 450, 390, { bouncy: true }),
    at("ledge-small", 680, 520),
    at("ledge-mid", 900, 650),
    at("ledge-crack", 1120, 780, { cracks: true }),
    at("ledge-wide", 880, 910),
    at("ledge-small", 640, 1040),
    at("ledge-bounce", 420, 1170, { bouncy: true }),
    at("ledge-mid", 200, 1300),
    at("ledge-lamp", 430, 1430),
    at("bridge", 660, 1560, { move: { range: 60, period: 5 } }),
    at("ledge-mid", 900, 1690),
    at("ledge-bounce", 1120, 1820, { bouncy: true }),
    at("ledge-small", 880, 1950),
    at("ledge-wide", 640, 2080),
    at("ledge-crack", 420, 2210, { cracks: true }),
    at("ledge-lamp", 200, 2340),
    at("summit", 680, 2500),
  ],
  side: [at("ledge-small", 1205, 560), at("ledge-small", 80, 1100), at("ledge-small", 1205, 2000)],
  hazards: [
    { kind: "beam", x: 230, h: 260 },
    { kind: "thrower", x: 1205, h: 560, facing: -1 },
    { kind: "saw", x: 790, h: 560, to: { x: 790, h: 760 }, period: 3.4 },
    { kind: "fence", x: 880, h: 910 },
    { kind: "thrower", x: 80, h: 1100, facing: 1, phase: 1.6 },
    { kind: "saw", x: 540, h: 1080, to: { x: 540, h: 1290 }, period: 3 },
    { kind: "beam", x: 900, h: 1690, phase: 1 },
    { kind: "thrower", x: 1205, h: 2000, facing: -1 },
    { kind: "saw", x: 760, h: 1990, to: { x: 760, h: 2200 }, period: 2.8 },
    { kind: "beam", x: 640, h: 2080, phase: 0.4 },
  ],
  hearts: [
    { x: 1120, h: 820 },
    { x: 420, h: 2250 },
  ],
};

/** 100 m of thunderstorm on a ridge: gusts push sideways, lightning strikes the rods after a crackle, stones roll on the wide ledges. */
const THUNDER_MAP: ClimbMap = {
  id: "thunder",
  wind: true,
  path: [
    at("ground", 640, 0),
    at("ledge-mid", 860, 130),
    at("ledge-lamp", 1090, 260),
    at("ledge-wide", 870, 390),
    at("ledge-small", 640, 520),
    at("ledge-mid", 420, 650),
    at("ledge-crack", 200, 780, { cracks: true }),
    at("ledge-mid", 420, 910),
    at("ledge-wide", 680, 1040),
    at("ledge-small", 920, 1170),
    at("bridge", 1110, 1300, { move: { range: 50, period: 5 } }),
    at("ledge-mid", 880, 1430),
    at("ledge-crack", 650, 1560, { cracks: true }),
    at("ledge-lamp", 420, 1690),
    at("ledge-wide", 180, 1820),
    at("ledge-small", 400, 1950),
    at("ledge-mid", 630, 2080),
    at("ledge-crack", 860, 2210, { cracks: true }),
    at("ledge-lamp", 1080, 2340),
    at("summit", 600, 2500),
  ],
  side: [at("ledge-small", 80, 480), at("ledge-small", 1205, 1650), at("ledge-small", 80, 2150)],
  hazards: [
    { kind: "boulder", x: 810, h: 428, to: { x: 930, h: 428 }, period: 3.6 },
    { kind: "thrower", x: 80, h: 480, facing: 1 },
    { kind: "bolt", x: 420, h: 650 },
    { kind: "bolt", x: 680, h: 1040, phase: 1.5 },
    { kind: "fence", x: 880, h: 1430 },
    { kind: "thrower", x: 1205, h: 1650, facing: -1, phase: 1.6 },
    { kind: "boulder", x: 120, h: 1858, to: { x: 240, h: 1858 }, period: 3.2 },
    { kind: "bolt", x: 630, h: 2080, phase: 2.5 },
    { kind: "thrower", x: 80, h: 2150, facing: 1 },
  ],
  hearts: [
    { x: 200, h: 820 },
    { x: 860, h: 2250 },
  ],
};

/** 100 m inside a clock tower: plank ledges jerk along like the hands, pendulums sweep the gaps, gears roll on rails. */
const CLOCK_MAP: ClimbMap = {
  id: "clock",
  path: [
    at("ground", 640, 0),
    at("ledge-lamp", 420, 130),
    at("ledge-mid", 200, 260),
    at("ledge-small", 420, 390),
    at("bridge", 660, 520, { move: { range: 70, period: 6, tick: true } }),
    at("ledge-mid", 900, 650),
    at("ledge-wide", 1120, 780),
    at("ledge-small", 900, 910),
    at("ledge-crack", 680, 1040, { cracks: true }),
    at("bridge", 450, 1170, { move: { range: 70, period: 6, tick: true } }),
    at("ledge-mid", 210, 1300),
    at("ledge-lamp", 430, 1430),
    at("ledge-wide", 680, 1560),
    at("ledge-small", 920, 1690),
    at("bridge", 1110, 1820, { move: { range: 70, period: 6, tick: true } }),
    at("ledge-mid", 880, 1950),
    at("ledge-crack", 650, 2080, { cracks: true }),
    at("bridge", 420, 2210, { move: { range: 70, period: 6, tick: true } }),
    at("ledge-lamp", 190, 2340),
    at("summit", 640, 2500),
  ],
  side: [at("ledge-small", 1205, 420), at("ledge-small", 80, 1000), at("ledge-small", 1205, 2250)],
  hazards: [
    { kind: "beam", x: 200, h: 260 },
    { kind: "thrower", x: 1205, h: 420, facing: -1 },
    { kind: "saw", x: 840, h: 688, to: { x: 960, h: 688 }, period: 3 },
    { kind: "log", x: 1010, h: 1380, length: 540, swing: 0.4, period: 4.4 },
    { kind: "thrower", x: 80, h: 1000, facing: 1, phase: 1.6 },
    { kind: "fence", x: 210, h: 1300 },
    { kind: "beam", x: 430, h: 1430, phase: 1 },
    { kind: "log", x: 800, h: 2160, length: 540, swing: 0.45, period: 4 },
    { kind: "saw", x: 820, h: 1988, to: { x: 940, h: 1988 }, period: 2.8 },
    { kind: "thrower", x: 1205, h: 2250, facing: -1 },
  ],
  hearts: [
    { x: 1120, h: 820 },
    { x: 650, h: 2120 },
  ],
};

/** The maps were drawn for a 1280 px wide world; spread them across the wider one, keeping each piece the same size. */
export const WIDEN = CLIMB.worldWidth / 1280;
export const widenX = (x: number) => CLIMB.worldWidth / 2 + (x - 640) * WIDEN;
const widenHazard = (hazard: Hazard): Hazard => ("to" in hazard ? { ...hazard, x: widenX(hazard.x), to: { ...hazard.to, x: widenX(hazard.to.x) } } : { ...hazard, x: widenX(hazard.x) });
/** Widest gap, edge to edge, left between two ledges when the map is spread out. */
const STEP_GAP = 180;
/** Gaps a player can read: `touch` is one walkway (inside the foot reach), `clear` and wider is a jump. Anything between looks joined and still drops the player. */
export const GAP = { touch: 10, clear: 110, widest: 200 } as const;

/** The `steps + 1` gaps that share `free` pixels: joined ones first, then the jumps. */
function stepGaps(free: number, steps: number): number[] {
  const even = free / (steps + 1);
  if (even <= 2 * CLIMB.footReach - 4 || even >= GAP.clear) return Array<number>(steps + 1).fill(even);
  const size = (jumps: number) => (free - (steps + 1 - jumps) * GAP.touch) / jumps;
  let jumps = 1;
  while (jumps < steps && size(jumps) > GAP.widest) jumps += 1;
  const jump = Math.max(GAP.clear, size(jumps));
  const joined = steps + 1 - jumps;
  // Too little room for a clear jump: the joined steps overlap instead.
  return [...Array<number>(joined).fill((free - jumps * jump) / joined), ...Array<number>(jumps).fill(jump)];
}

/** Spread ledges leave gaps too wide to jump: fill them with small steps at the lower ledge's height, a run to the side. */
function withSteps(path: readonly LevelPlatform[]): LevelPlatform[] {
  const out: LevelPlatform[] = [path[0]];
  for (const to of path.slice(1)) {
    const from = out[out.length - 1];
    const side = Math.sign(to.x - from.x);
    const start = from.half + (from.move?.range ?? 0);
    const gap = Math.abs(to.x - from.x) - start - to.half - (to.move?.range ?? 0);
    const steps = Math.max(0, Math.ceil((gap - STEP_GAP) / (STEP_GAP + 2 * HALF["ledge-small"])));
    const gaps = stepGaps(gap - steps * 2 * HALF["ledge-small"], steps);
    let edge = start;
    for (let i = 0; i < steps; i += 1) {
      edge += gaps[i];
      out.push(at("ledge-small", from.x + side * (edge + HALF["ledge-small"]), from.h));
      edge += 2 * HALF["ledge-small"];
    }
    out.push(to);
  }
  return out;
}

const widen = (map: ClimbMap): ClimbMap => ({
  ...map,
  // The summit keeps its old distance from the ledge below: it is higher than a normal step, so a wider gap would be out of reach.
  path: withSteps(
    map.path.map((platform, i) => ({
      ...platform,
      half: platform.art === "ground" ? platform.half * WIDEN : platform.half,
      x: platform.art === "summit" ? widenX(map.path[i - 1].x) + platform.x - map.path[i - 1].x : widenX(platform.x),
    })),
  ).map((platform) => (map.slippery && platform.art !== "ground" && platform.art !== "summit" ? { ...platform, icy: true } : platform)),
  side: map.side.map((platform) => ({ ...platform, x: widenX(platform.x) })),
  hazards: map.hazards.map(widenHazard),
  hearts: map.hearts.map((heart) => ({ ...heart, x: widenX(heart.x) })),
});

export const CLIMB_MAPS: Record<MapId, ClimbMap> = { snow: widen(SNOW_MAP), desert: widen(DESERT_MAP), forest: widen(FOREST_MAP), ice: widen(ICE_MAP), storm: widen(STORM_MAP), cloud: widen(CLOUD_MAP), mushroom: widen(MUSHROOM_MAP), factory: widen(FACTORY_MAP), waterfall: widen(WATERFALL_MAP), seabed: widen(SEABED_MAP), thunder: widen(THUNDER_MAP), clock: widen(CLOCK_MAP) };

/** How much faster the obstacles move on each stage after the first, up to `max`. */
export const STAGE_TEMPO = { step: 0.12, max: 1.6 } as const;
export const stageTempo = (stage: number) => Math.min(STAGE_TEMPO.max, 1 + Math.max(0, stage) * STAGE_TEMPO.step);
