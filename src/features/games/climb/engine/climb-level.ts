import type { CrackTiming, Hazard } from "@/features/games/climb/engine/climb-hazards";
import { CLIMB, STILL, type Flow, type Platform } from "@/features/games/climb/engine/climb-physics";

export type PlatformArt = "ground" | "ledge-wide" | "ledge-lamp" | "ledge-mid" | "ledge-small" | "ledge-crack" | "ledge-bounce" | "ledge-belt" | "ledge-moss" | "ledge-web" | "ledge-sink" | "ledge-plate" | "ledge-ghost" | "bridge" | "summit";
/** `cracks`: breaks shortly after somebody steps on it, then grows back. `snowy`: snow hangs under it and falls on whoever bumps it from below. `sinks`: goes down under the feet. `arrow`: a pressure plate, whose arrow flies to this side. `fades`: comes and goes, this many seconds ahead of the clock. */
export type LevelPlatform = Platform & { art: PlatformArt; cracks?: boolean; snowy?: boolean; sinks?: boolean; arrow?: 1 | -1; fades?: number };

/** A column of moving water, between the heights `h` and `top`. */
export type Column = { x: number; half: number; h: number; top: number };

export type MapId = "snow" | "desert" | "forest" | "ice" | "storm" | "cloud" | "mushroom" | "factory" | "waterfall" | "sea" | "thunder" | "clock" | "web" | "swamp" | "pyramid" | "castle" | "volcano" | "dark" | "waterfall2" | "sea2" | "thunder2" | "clock2";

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
  /** Under water: jumps go higher and everything sinks slowly. */
  sunk?: boolean;
  /** Light gravity: a jump reaches as high as on land but hangs longer and carries further. */
  floats?: boolean;
  /** Falling water: whoever is in the air inside it is pressed down. */
  streams?: readonly Column[];
  /** Bubbles: whoever is inside is carried up, off a ledge too. */
  bubbles?: readonly Column[];
  /** How long the cracked ledges of this map hold and stay away, when not the usual. */
  crack?: CrackTiming;
  /** Lava rises from under the ground. */
  lava?: boolean;
  /** A dark cave: the climber sees only a circle around them, and wider for a while after touching one of these crystals. */
  crystals?: readonly { x: number; h: number }[];
};

export const PIXELS_PER_METER = 25;

const HALF: Record<PlatformArt, number> = { ground: 860, "ledge-wide": 180, "ledge-lamp": 150, "ledge-mid": 115, "ledge-small": 75, "ledge-crack": 75, "ledge-bounce": 75, "ledge-belt": 150, "ledge-moss": 115, "ledge-web": 115, "ledge-sink": 115, "ledge-plate": 115, "ledge-ghost": 115, bridge: 105, summit: 240 };

/** Pixels per second of a conveyor: a third of a run. */
const BELT = 140;

const at = (art: PlatformArt, x: number, h: number, more?: Pick<LevelPlatform, "move" | "cracks" | "bouncy" | "belt" | "icy" | "snowy" | "sticky" | "sinks" | "arrow" | "fades">): LevelPlatform => ({ art, x, h, half: HALF[art], ...more });

/** 100 m of snow in switchbacks: right, left, right, left, right, then the summit. Snow hangs under the ledges that have the route, or a ledge a double jump below, right under them. */
const SNOW_MAP: ClimbMap = {
  id: "snow",
  path: [
    at("ground", 640, 0),
    at("ledge-lamp", 800, 130),
    at("ledge-mid", 1080, 260),
    at("ledge-mid", 850, 390, { snowy: true }),
    at("ledge-small", 620, 520),
    at("ledge-crack", 400, 650, { cracks: true }),
    at("ledge-lamp", 170, 780),
    at("ledge-mid", 430, 910, { snowy: true }),
    at("ledge-small", 650, 1040),
    at("ledge-small", 860, 1170),
    at("ledge-wide", 1080, 1300, { snowy: true }),
    at("ledge-mid", 830, 1430, { snowy: true }),
    at("bridge", 610, 1560, { move: { range: 50, period: 5 } }),
    at("ledge-crack", 390, 1690, { cracks: true }),
    at("ledge-mid", 170, 1820),
    at("ledge-small", 420, 1950, { snowy: true }),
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

/** Width of a waterfall, and how far it reaches: from the pool to above the summit. */
const STREAM = { half: 60, h: 0, top: 2800 } as const;

/** 100 m of jungle cliff split in three banks by two waterfalls: up the middle, over to the right bank, back across both falls to the left bank, and home to the middle. Each crossing is a jump through the water, and one of its banks is wet moss. */
const WATERFALL_MAP: ClimbMap = {
  id: "waterfall",
  streams: [
    { x: 440, ...STREAM },
    { x: 840, ...STREAM },
  ],
  path: [
    at("ground", 640, 0),
    at("ledge-mid", 600, 130),
    at("ledge-small", 700, 260),
    at("ledge-mid", 740, 390),
    at("ledge-moss", 940, 520, { icy: true }),
    at("ledge-lamp", 1130, 650),
    at("ledge-small", 1010, 780),
    at("ledge-wide", 1120, 910),
    at("ledge-moss", 940, 1040, { icy: true }),
    at("ledge-mid", 740, 1170),
    at("ledge-moss", 540, 1300, { icy: true }),
    at("ledge-mid", 340, 1430),
    at("ledge-lamp", 150, 1560),
    at("ledge-crack", 270, 1690, { cracks: true }),
    at("ledge-wide", 150, 1820),
    at("ledge-moss", 340, 1950, { icy: true }),
    at("ledge-mid", 540, 2080),
    at("ledge-crack", 700, 2210, { cracks: true }),
    at("ledge-lamp", 600, 2340),
    at("summit", 640, 2500),
  ],
  side: [at("ledge-small", 640, 700), at("ledge-small", 640, 1690), at("ledge-small", 1000, 2140)],
  hazards: [
    { kind: "thrower", x: 640, h: 700, facing: 1 },
    { kind: "fence", x: 1130, h: 650 },
    { kind: "icicle", x: 1010, h: 1080, drop: 208 },
    { kind: "boulder", x: 1058, h: 948, to: { x: 1182, h: 948 }, period: 3.4 },
    { kind: "icicle", x: 940, h: 1340, drop: 208, phase: 1.1 },
    { kind: "icicle", x: 540, h: 1600, drop: 208, phase: 0.5 },
    { kind: "fence", x: 150, h: 1560 },
    { kind: "thrower", x: 640, h: 1690, facing: -1, phase: 1.6 },
    { kind: "boulder", x: 88, h: 1858, to: { x: 212, h: 1858 }, period: 3 },
    { kind: "icicle", x: 340, h: 2250, drop: 208, phase: 1.7 },
    { kind: "thrower", x: 1000, h: 2140, facing: -1 },
    { kind: "beam", x: 600, h: 2340, phase: 1 },
  ],
  hearts: [
    { x: 150, h: 1730 },
    { x: 700, h: 2380 },
  ],
};

/** A column of bubbles from the ledge at `h` to just under the ledge `rise` higher: whoever steps in comes out standing on that one. */
const lift = (x: number, h: number, rise: number): Column => ({ x, half: 40, h, top: h + rise - 10 });

/** 100 m of sea floor in a funnel: wide swings at the bottom that narrow towards the top. Everything is lighter under water, and at three turns a column of bubbles carries past the far ledge. Jellyfish drift across the way. */
const SEA_MAP: ClimbMap = {
  id: "sea",
  sunk: true,
  bubbles: [lift(895, 130, 260), lift(800, 1170, 260), lift(680, 2080, 260)],
  path: [
    at("ground", 640, 0),
    at("ledge-mid", 880, 130),
    at("ledge-lamp", 1120, 260),
    at("ledge-small", 900, 390),
    at("ledge-mid", 660, 520),
    at("ledge-crack", 420, 650, { cracks: true }),
    at("ledge-wide", 170, 780),
    at("ledge-small", 380, 910),
    at("ledge-mid", 600, 1040),
    at("ledge-small", 820, 1170),
    at("ledge-lamp", 1000, 1300),
    at("ledge-mid", 780, 1430),
    at("bridge", 540, 1560, { move: { range: 50, period: 5 } }),
    at("ledge-wide", 300, 1690),
    at("ledge-crack", 590, 1820, { cracks: true }),
    at("ledge-mid", 880, 1950),
    at("ledge-small", 660, 2080),
    at("ledge-lamp", 440, 2210),
    at("ledge-mid", 700, 2340),
    at("summit", 640, 2500),
  ],
  side: [at("ledge-small", 300, 420), at("ledge-small", 1100, 1500), at("ledge-small", 150, 2150)],
  hazards: [
    { kind: "fence", x: 1120, h: 260 },
    { kind: "thrower", x: 300, h: 420, facing: 1 },
    { kind: "saw", x: 540, h: 560, to: { x: 540, h: 800 }, period: 3.8 },
    { kind: "beam", x: 200, h: 780 },
    { kind: "saw", x: 710, h: 1080, to: { x: 710, h: 1320 }, period: 3.4 },
    { kind: "fence", x: 1000, h: 1300 },
    { kind: "thrower", x: 1100, h: 1500, facing: -1, phase: 1.6 },
    { kind: "fence", x: 330, h: 1690 },
    { kind: "saw", x: 735, h: 1860, to: { x: 735, h: 2090 }, period: 3 },
    { kind: "beam", x: 880, h: 1950, phase: 1 },
    { kind: "thrower", x: 150, h: 2150, facing: 1 },
  ],
  hearts: [
    { x: 170, h: 950 },
    { x: 300, h: 1860 },
  ],
};

/** 100 m of storm crags in a sawtooth: three stairs to the right, and from the top of each a long row of steps back to the left wall. Lightning strikes the ends of the stairs and the rows between them. */
const THUNDER_MAP: ClimbMap = {
  id: "thunder",
  path: [
    at("ground", 640, 0),
    at("ledge-mid", 420, 130),
    at("ledge-small", 560, 260),
    at("ledge-lamp", 700, 390),
    at("ledge-small", 840, 520),
    at("ledge-crack", 980, 650, { cracks: true }),
    at("ledge-wide", 1120, 780),
    at("ledge-mid", 260, 910),
    at("ledge-small", 400, 1040),
    at("ledge-mid", 540, 1170),
    at("ledge-crack", 680, 1300, { cracks: true }),
    at("ledge-lamp", 820, 1430),
    at("ledge-small", 960, 1560),
    at("ledge-wide", 1100, 1690),
    at("ledge-mid", 240, 1820),
    at("ledge-small", 380, 1950),
    at("ledge-lamp", 520, 2080),
    at("ledge-crack", 660, 2210, { cracks: true }),
    at("ledge-mid", 800, 2340),
    at("summit", 760, 2500),
  ],
  side: [at("ledge-small", 980, 300), at("ledge-small", 480, 1480)],
  // The bolts at 911, 753, 891 and 733 stand on steps that `withSteps` puts into the rows.
  hazards: [
    { kind: "thrower", x: 980, h: 300, facing: -1 },
    { kind: "fence", x: 700, h: 390 },
    { kind: "bolt", x: 1150, h: 780 },
    { kind: "bolt", x: 911, h: 780, phase: 1.2 },
    { kind: "bolt", x: 753, h: 780, phase: 2.4 },
    { kind: "beam", x: 540, h: 1170 },
    { kind: "fence", x: 820, h: 1430 },
    { kind: "thrower", x: 480, h: 1480, facing: 1, phase: 1.6 },
    { kind: "bolt", x: 1130, h: 1690, phase: 0.6 },
    { kind: "bolt", x: 891, h: 1690, phase: 1.8 },
    { kind: "bolt", x: 733, h: 1690, phase: 3 },
    { kind: "bolt", x: 550, h: 2080, phase: 1.5 },
  ],
  hearts: [
    { x: 560, h: 430 },
    { x: 960, h: 1730 },
  ],
};

/** 100 m of clock tower in the swing of a pendulum: a shaft of ledges up the middle, and a shelf to the right, then to the left, between each two. Every other ledge of the shaft is a turning gear that carries whoever stands on it, and two pendulums swing across the shaft. */
const CLOCK_MAP: ClimbMap = {
  id: "clock",
  path: [
    at("ground", 640, 0),
    at("ledge-lamp", 960, 130),
    at("ledge-belt", 640, 260, { belt: -BELT }),
    at("ledge-mid", 320, 390),
    at("ledge-mid", 660, 520),
    at("ledge-wide", 980, 650),
    at("ledge-belt", 640, 780, { belt: BELT }),
    at("ledge-lamp", 300, 910),
    at("ledge-crack", 620, 1040, { cracks: true }),
    at("ledge-mid", 940, 1170),
    at("ledge-belt", 640, 1300, { belt: -BELT }),
    at("ledge-wide", 320, 1430),
    at("ledge-small", 660, 1560),
    at("ledge-lamp", 980, 1690),
    at("ledge-belt", 640, 1820, { belt: BELT }),
    at("ledge-mid", 300, 1950),
    at("ledge-crack", 620, 2080, { cracks: true }),
    at("ledge-mid", 940, 2210),
    at("ledge-belt", 640, 2340, { belt: -BELT }),
    at("summit", 640, 2500),
  ],
  side: [at("ledge-small", 1000, 420), at("ledge-small", 250, 1200), at("ledge-small", 1000, 1980)],
  hazards: [
    { kind: "thrower", x: 1000, h: 420, facing: -1 },
    { kind: "saw", x: 820, h: 560, to: { x: 820, h: 800 }, period: 3.2 },
    { kind: "fence", x: 1010, h: 650 },
    { kind: "log", x: 640, h: 1270, length: 400, swing: 0.5, period: 4.4 },
    { kind: "beam", x: 940, h: 1170 },
    { kind: "thrower", x: 250, h: 1200, facing: 1, phase: 1.6 },
    { kind: "fence", x: 290, h: 1430 },
    { kind: "saw", x: 480, h: 1470, to: { x: 480, h: 1700 }, period: 3 },
    { kind: "log", x: 640, h: 2330, length: 420, swing: 0.5, period: 4 },
    { kind: "thrower", x: 1000, h: 1980, facing: -1 },
    { kind: "beam", x: 940, h: 2210, phase: 1 },
  ],
  hearts: [
    { x: 320, h: 560 },
    { x: 980, h: 1860 },
  ],
};

/** 100 m of spider cave in long diagonals: three ledges one way, then back. Every third ledge or so is covered in web that holds the feet, and spiders drop on their threads over the plain ones between. */
const WEB_MAP: ClimbMap = {
  id: "web",
  path: [
    at("ground", 640, 0),
    at("ledge-mid", 860, 130),
    at("ledge-web", 1080, 260, { sticky: true }),
    at("ledge-lamp", 880, 390),
    at("ledge-small", 660, 520),
    at("ledge-web", 440, 650, { sticky: true }),
    at("ledge-wide", 200, 780),
    at("ledge-crack", 420, 910, { cracks: true }),
    at("ledge-mid", 640, 1040),
    at("ledge-web", 860, 1170, { sticky: true }),
    at("ledge-lamp", 1090, 1300),
    at("ledge-mid", 870, 1430),
    at("bridge", 640, 1560, { move: { range: 50, period: 5 } }),
    at("ledge-web", 420, 1690, { sticky: true }),
    at("ledge-wide", 190, 1820),
    at("ledge-web", 410, 1950, { sticky: true }),
    at("ledge-small", 630, 2080),
    at("ledge-crack", 850, 2210, { cracks: true }),
    at("ledge-web", 1070, 2340, { sticky: true }),
    at("summit", 620, 2500),
  ],
  side: [at("ledge-small", 80, 560), at("ledge-small", 1205, 1040), at("ledge-small", 80, 2110)],
  // A spider hangs 200 px over its ledge and comes down to the chest: 390 + 45 + 200.
  hazards: [
    { kind: "spider", x: 880, h: 635, drop: 200 },
    { kind: "thrower", x: 80, h: 560, facing: 1 },
    { kind: "boulder", x: 138, h: 818, to: { x: 262, h: 818 }, period: 3.4 },
    { kind: "spider", x: 640, h: 1285, drop: 200, phase: 1.2 },
    { kind: "thrower", x: 1205, h: 1040, facing: -1, phase: 1.6 },
    { kind: "fence", x: 1090, h: 1300 },
    { kind: "beam", x: 870, h: 1430 },
    { kind: "fence", x: 150, h: 1820 },
    { kind: "spider", x: 240, h: 2065, drop: 200, phase: 2.4 },
    { kind: "spider", x: 630, h: 2325, drop: 200, phase: 0.6 },
    { kind: "thrower", x: 80, h: 2110, facing: 1 },
  ],
  hearts: [
    { x: 420, h: 1080 },
    { x: 850, h: 2380 },
  ],
};

/** 100 m of swamp in slow meanders. Every other ledge is a raft of lily pads that sinks under the feet, so nobody rests where the next jump starts; mud bubbles pop on the firm ledges between. */
const SWAMP_MAP: ClimbMap = {
  id: "swamp",
  path: [
    at("ground", 640, 0),
    at("ledge-lamp", 420, 130),
    at("ledge-sink", 200, 260, { sinks: true }),
    at("ledge-mid", 400, 390),
    at("ledge-sink", 620, 520, { sinks: true }),
    at("ledge-wide", 860, 650),
    at("ledge-sink", 1090, 780, { sinks: true }),
    at("ledge-mid", 900, 910),
    at("ledge-crack", 690, 1040, { cracks: true }),
    at("ledge-sink", 480, 1170, { sinks: true }),
    at("ledge-lamp", 250, 1300),
    at("ledge-sink", 450, 1430, { sinks: true }),
    at("bridge", 660, 1560, { move: { range: 50, period: 5 } }),
    at("ledge-wide", 900, 1690),
    at("ledge-sink", 1100, 1820, { sinks: true }),
    at("ledge-mid", 890, 1950),
    at("ledge-sink", 680, 2080, { sinks: true }),
    at("ledge-small", 470, 2210),
    at("ledge-sink", 260, 2340, { sinks: true }),
    at("summit", 700, 2500),
  ],
  side: [at("ledge-small", 1205, 430), at("ledge-small", 80, 1000), at("ledge-small", 1205, 2100)],
  hazards: [
    { kind: "mud", x: 400, h: 390 },
    { kind: "thrower", x: 1205, h: 430, facing: -1 },
    { kind: "boulder", x: 798, h: 688, to: { x: 922, h: 688 }, period: 3.4 },
    { kind: "mud", x: 900, h: 910, phase: 1.2 },
    { kind: "thrower", x: 80, h: 1000, facing: 1, phase: 1.6 },
    { kind: "fence", x: 250, h: 1300 },
    { kind: "mud", x: 860, h: 1690, phase: 0.6 },
    { kind: "beam", x: 940, h: 1690 },
    { kind: "mud", x: 890, h: 1950, phase: 2 },
    { kind: "thrower", x: 1205, h: 2100, facing: -1 },
    { kind: "saw", x: 575, h: 2110, to: { x: 575, h: 2330 }, period: 3 },
  ],
  hearts: [
    { x: 690, h: 1210 },
    { x: 470, h: 2380 },
  ],
};

/** 100 m inside a pyramid, back and forth between its walls. Every third ledge or so is a pressure plate: a step on it shoots an arrow along the row, from the middle of the hall towards the nearer wall. Stones roll on the wide ledges. */
const PYRAMID_MAP: ClimbMap = {
  id: "pyramid",
  path: [
    at("ground", 640, 0),
    at("ledge-mid", 430, 130),
    at("ledge-lamp", 210, 260),
    at("ledge-plate", 420, 390, { arrow: -1 }),
    at("ledge-wide", 660, 520),
    at("ledge-plate", 900, 650, { arrow: 1 }),
    at("ledge-mid", 1110, 780),
    at("ledge-crack", 900, 910, { cracks: true }),
    at("ledge-plate", 690, 1040, { arrow: 1 }),
    at("ledge-mid", 480, 1170),
    at("ledge-wide", 250, 1300),
    at("ledge-plate", 470, 1430, { arrow: -1 }),
    at("bridge", 690, 1560, { move: { range: 50, period: 5 } }),
    at("ledge-lamp", 910, 1690),
    at("ledge-plate", 1110, 1820, { arrow: 1 }),
    at("ledge-wide", 880, 1950),
    at("ledge-plate", 660, 2080, { arrow: 1 }),
    at("ledge-crack", 450, 2210, { cracks: true }),
    at("ledge-plate", 240, 2340, { arrow: -1 }),
    at("summit", 690, 2500),
  ],
  side: [at("ledge-small", 1205, 430), at("ledge-small", 80, 1000), at("ledge-small", 1205, 2100)],
  hazards: [
    { kind: "thrower", x: 1205, h: 430, facing: -1 },
    { kind: "boulder", x: 598, h: 558, to: { x: 722, h: 558 }, period: 3.6 },
    { kind: "fence", x: 1110, h: 780 },
    { kind: "thrower", x: 80, h: 1000, facing: 1, phase: 1.6 },
    { kind: "beam", x: 480, h: 1170 },
    { kind: "boulder", x: 188, h: 1338, to: { x: 312, h: 1338 }, period: 3.2 },
    { kind: "fence", x: 880, h: 1690 },
    { kind: "beam", x: 940, h: 1690, phase: 1 },
    { kind: "boulder", x: 818, h: 1988, to: { x: 942, h: 1988 }, period: 3 },
    { kind: "thrower", x: 1205, h: 2100, facing: -1 },
    { kind: "saw", x: 555, h: 2110, to: { x: 555, h: 2330 }, period: 3 },
  ],
  hearts: [
    { x: 900, h: 1080 },
    { x: 450, h: 2380 },
  ],
};

/** 100 m of haunted castle, hall to hall. Nine ledges are ghostly: solid, then a flicker, then away for a moment. Two in a row never go together, so there is always a way; ghosts drift across it and hurt only while they are all there. */
const CASTLE_MAP: ClimbMap = {
  id: "castle",
  path: [
    at("ground", 640, 0),
    at("ledge-lamp", 850, 130),
    at("ledge-mid", 1070, 260),
    at("ledge-ghost", 860, 390, { fades: 0 }),
    at("ledge-mid", 650, 520),
    at("ledge-ghost", 440, 650, { fades: 1.9 }),
    at("ledge-wide", 210, 780),
    at("ledge-ghost", 430, 910, { fades: 0 }),
    at("ledge-ghost", 650, 1040, { fades: 1.9 }),
    at("ledge-lamp", 870, 1170),
    at("ledge-crack", 1080, 1300, { cracks: true }),
    at("ledge-ghost", 870, 1430, { fades: 0 }),
    at("ledge-mid", 660, 1560),
    at("ledge-ghost", 450, 1690, { fades: 1.9 }),
    at("ledge-wide", 230, 1820),
    at("ledge-ghost", 440, 1950, { fades: 0 }),
    at("ledge-ghost", 650, 2080, { fades: 1.9 }),
    at("ledge-mid", 860, 2210),
    at("ledge-ghost", 1070, 2340, { fades: 0 }),
    at("summit", 620, 2500),
  ],
  side: [at("ledge-small", 1205, 560), at("ledge-small", 80, 1300), at("ledge-small", 1205, 2110)],
  hazards: [
    { kind: "thrower", x: 1205, h: 560, facing: -1 },
    { kind: "ghost", x: 590, h: 560, to: { x: 710, h: 560 }, period: 4 },
    { kind: "fence", x: 240, h: 780 },
    { kind: "ghost", x: 760, h: 1080, to: { x: 760, h: 1300 }, period: 3.6, phase: 1 },
    { kind: "thrower", x: 80, h: 1300, facing: 1, phase: 1.6 },
    { kind: "beam", x: 870, h: 1170 },
    { kind: "fence", x: 660, h: 1560 },
    { kind: "ghost", x: 170, h: 1860, to: { x: 290, h: 1860 }, period: 3.4 },
    { kind: "log", x: 545, h: 2560, length: 420, swing: 0.45, period: 4.2 },
    { kind: "thrower", x: 1205, h: 2110, facing: -1 },
    { kind: "beam", x: 860, h: 2210, phase: 1 },
  ],
  hearts: [
    { x: 1080, h: 1470 },
    { x: 230, h: 1990 },
  ],
};

/** 100 m up a volcano. Lava rises from the ground while the clock runs and sinks back after each question: keep climbing. Vents blow, lava drips from the ledges above, golems throw fireballs. */
const VOLCANO_MAP: ClimbMap = {
  id: "volcano",
  lava: true,
  path: [
    at("ground", 640, 0),
    at("ledge-lamp", 420, 130),
    at("ledge-mid", 190, 260),
    at("ledge-wide", 460, 390),
    at("ledge-crack", 720, 520, { cracks: true }),
    at("ledge-mid", 940, 650),
    at("ledge-lamp", 1130, 780),
    at("ledge-mid", 890, 910),
    at("ledge-crack", 660, 1040, { cracks: true }),
    at("ledge-wide", 410, 1170),
    at("ledge-small", 180, 1300),
    at("ledge-mid", 420, 1430),
    at("bridge", 650, 1560, { move: { range: 50, period: 5 } }),
    at("ledge-mid", 880, 1690),
    at("ledge-wide", 1100, 1820),
    at("ledge-crack", 870, 1950, { cracks: true }),
    at("ledge-mid", 640, 2080),
    at("ledge-small", 420, 2210),
    at("ledge-lamp", 190, 2340),
    at("summit", 640, 2500),
  ],
  side: [at("ledge-small", 1205, 430), at("ledge-small", 80, 1000), at("ledge-small", 1205, 2110)],
  hazards: [
    { kind: "thrower", x: 1205, h: 430, facing: -1 },
    { kind: "fence", x: 520, h: 390 },
    { kind: "beam", x: 940, h: 650 },
    { kind: "icicle", x: 890, h: 1210, drop: 208 },
    { kind: "thrower", x: 80, h: 1000, facing: 1, phase: 1.6 },
    { kind: "fence", x: 350, h: 1170 },
    { kind: "icicle", x: 420, h: 1730, drop: 208, phase: 0.8 },
    { kind: "beam", x: 880, h: 1690, phase: 1 },
    { kind: "fence", x: 1160, h: 1820 },
    { kind: "icicle", x: 640, h: 2380, drop: 208, phase: 1.4 },
    { kind: "thrower", x: 1205, h: 2110, facing: -1 },
    { kind: "beam", x: 190, h: 2340, phase: 0.5 },
  ],
  hearts: [
    { x: 660, h: 1080 },
    { x: 420, h: 2250 },
  ],
};

/** 100 m of dark cave: each climber sees only a little around them, more for a while after touching a crystal. Bats fly, stones fall from the roof, stalagmites stand on the ledges. */
const DARK_MAP: ClimbMap = {
  id: "dark",
  path: [
    at("ground", 640, 0),
    at("ledge-mid", 860, 130),
    at("ledge-lamp", 1090, 260),
    at("ledge-mid", 860, 390),
    at("ledge-wide", 600, 520),
    at("ledge-crack", 350, 650, { cracks: true }),
    at("ledge-mid", 150, 780),
    at("ledge-small", 380, 910),
    at("ledge-wide", 630, 1040),
    at("ledge-mid", 880, 1170),
    at("ledge-lamp", 1110, 1300),
    at("ledge-crack", 880, 1430, { cracks: true }),
    at("bridge", 650, 1560, { move: { range: 50, period: 5 } }),
    at("ledge-mid", 420, 1690),
    at("ledge-wide", 190, 1820),
    at("ledge-small", 420, 1950),
    at("ledge-mid", 650, 2080),
    at("ledge-crack", 880, 2210, { cracks: true }),
    at("ledge-lamp", 1100, 2340),
    at("summit", 640, 2500),
  ],
  side: [],
  hazards: [
    { kind: "fence", x: 1150, h: 260 },
    { kind: "saw", x: 480, h: 600, to: { x: 720, h: 600 }, period: 3.6 },
    { kind: "icicle", x: 150, h: 1080, drop: 208 },
    { kind: "fence", x: 690, h: 1040 },
    { kind: "saw", x: 990, h: 1230, to: { x: 990, h: 1400 }, period: 3.2 },
    { kind: "icicle", x: 420, h: 1990, drop: 208, phase: 0.6 },
    { kind: "fence", x: 130, h: 1820 },
    { kind: "saw", x: 540, h: 2010, to: { x: 760, h: 2010 }, period: 3.4 },
    { kind: "icicle", x: 1100, h: 2640, drop: 208, phase: 1.2 },
  ],
  hearts: [
    { x: 380, h: 950 },
    { x: 650, h: 2120 },
  ],
  crystals: [
    { x: 1090, h: 300 },
    { x: 150, h: 820 },
    { x: 1110, h: 1340 },
    { x: 190, h: 1860 },
    { x: 1100, h: 2380 },
  ],
};

/** 100 m up a waterfall: geysers on the ledges wash climbers off, logs drift along the wide pools. */
const WATERFALL2_MAP: ClimbMap = {
  id: "waterfall2",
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
    { kind: "geyser", x: 1100, h: 260 },
    { kind: "thrower", x: 80, h: 520, facing: 1 },
    { kind: "boulder", x: 110, h: 818, to: { x: 230, h: 818 }, period: 3.6 },
    { kind: "geyser", x: 620, h: 1040, phase: 1.2 },
    { kind: "thrower", x: 1205, h: 1100, facing: -1, phase: 1.6 },
    { kind: "boulder", x: 800, h: 1468, to: { x: 920, h: 1468 }, period: 3.2 },
    { kind: "geyser", x: 420, h: 1690, phase: 0.6 },
    { kind: "thrower", x: 80, h: 1960, facing: 1 },
    { kind: "boulder", x: 570, h: 2118, to: { x: 690, h: 2118 }, period: 3 },
    { kind: "geyser", x: 1080, h: 2340, phase: 2 },
  ],
  hearts: [
    { x: 400, h: 950 },
    { x: 860, h: 2250 },
  ],
};

/** 100 m of seabed: everything floats, so jumps hang long. Bubbles throw upwards, jellyfish bob in the gaps, vents boil. */
const SEA2_MAP: ClimbMap = {
  id: "sea2",
  floats: true,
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
const THUNDER2_MAP: ClimbMap = {
  id: "thunder2",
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
    { kind: "rod", x: 420, h: 650 },
    { kind: "rod", x: 680, h: 1040, phase: 1.5 },
    { kind: "fence", x: 880, h: 1430 },
    { kind: "thrower", x: 1205, h: 1650, facing: -1, phase: 1.6 },
    { kind: "boulder", x: 120, h: 1858, to: { x: 240, h: 1858 }, period: 3.2 },
    { kind: "rod", x: 630, h: 2080, phase: 2.5 },
    { kind: "thrower", x: 80, h: 2150, facing: 1 },
  ],
  hearts: [
    { x: 200, h: 820 },
    { x: 860, h: 2250 },
  ],
};

/** 100 m inside a clock tower: plank ledges jerk along like the hands, pendulums sweep the gaps, gears roll on rails. */
const CLOCK2_MAP: ClimbMap = {
  id: "clock2",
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
  crystals: map.crystals?.map((crystal) => ({ ...crystal, x: widenX(crystal.x) })),
  streams: map.streams?.map((column) => ({ ...column, x: widenX(column.x) })),
  bubbles: map.bubbles?.map((column) => ({ ...column, x: widenX(column.x) })),
});

export const CLIMB_MAPS: Record<MapId, ClimbMap> = { snow: widen(SNOW_MAP), desert: widen(DESERT_MAP), forest: widen(FOREST_MAP), ice: widen(ICE_MAP), storm: widen(STORM_MAP), cloud: widen(CLOUD_MAP), mushroom: widen(MUSHROOM_MAP), factory: widen(FACTORY_MAP), waterfall: widen(WATERFALL_MAP), sea: widen(SEA_MAP), thunder: widen(THUNDER_MAP), clock: widen(CLOCK_MAP), web: widen(WEB_MAP), swamp: widen(SWAMP_MAP), pyramid: widen(PYRAMID_MAP), castle: widen(CASTLE_MAP), volcano: widen(VOLCANO_MAP), dark: widen(DARK_MAP), waterfall2: widen(WATERFALL2_MAP), sea2: widen(SEA2_MAP), thunder2: widen(THUNDER2_MAP), clock2: widen(CLOCK2_MAP) };

/** Under water a jump is a third higher (two jumps reach three ledges up, never four) and sinking is slow. A waterfall nearly doubles the pull: a jump inside it no longer reaches the next ledge, and a jump through it needs the second jump on the far side. Bubbles rise a little slower than a run. */
export const WATER = { sea: { gravity: 0.75, fall: 0.4, lift: 0 }, light: { gravity: 0.6, fall: 0.775, lift: 0, jump: 0.775 }, stream: { gravity: 1.9, fall: 1.2, lift: 0 }, bubble: 420 } as const;

const inside = (columns: readonly Column[] | undefined, x: number, h: number) => columns?.some((column) => Math.abs(x - column.x) <= column.half && h >= column.h && h < column.top) ?? false;

/** What the water of the map does to a climber at this spot. */
export function flowAt(map: ClimbMap, x: number, h: number): Flow {
  const around = map.sunk ? WATER.sea : map.floats ? WATER.light : STILL;
  if (inside(map.bubbles, x, h)) return { ...around, lift: WATER.bubble };
  return inside(map.streams, x, h) ? WATER.stream : around;
}

/** How much faster the obstacles move on each stage after the first, up to `max`. */
export const STAGE_TEMPO = { step: 0.12, max: 1.6 } as const;
export const stageTempo = (stage: number) => Math.min(STAGE_TEMPO.max, 1 + Math.max(0, stage) * STAGE_TEMPO.step);
