import type { Platform } from "@/features/games/climb/engine/climb-physics";

export type PlatformArt = "ground" | "ledge-wide" | "ledge-lamp" | "ledge-mid" | "ledge-small" | "bridge" | "summit";
export type LevelPlatform = Platform & { art: PlatformArt };

export const PIXELS_PER_METER = 25;

const HALF: Record<PlatformArt, number> = { ground: 690, "ledge-wide": 180, "ledge-lamp": 150, "ledge-mid": 115, "ledge-small": 75, bridge: 105, summit: 240 };

const at = (art: PlatformArt, x: number, h: number, move?: Platform["move"]): LevelPlatform => ({ art, x, h, half: HALF[art], move });

/** One hand-made 100 m climb. Index 0 is the ground, the last one is the finish. */
export const TRIAL_LEVEL: readonly LevelPlatform[] = [
  at("ground", 640, 0),
  at("ledge-lamp", 930, 150),
  at("bridge", 640, 310),
  at("ledge-mid", 300, 450),
  at("ledge-small", 600, 620),
  at("ledge-wide", 1000, 760),
  at("bridge", 640, 930, { range: 120, period: 5 }),
  at("ledge-lamp", 260, 1080),
  at("ledge-small", 560, 1250),
  at("ledge-small", 840, 1400),
  at("ledge-mid", 1110, 1550),
  at("bridge", 750, 1710, { range: 170, period: 5.5 }),
  at("ledge-wide", 330, 1860),
  at("ledge-small", 660, 2030),
  at("ledge-small", 930, 2180),
  at("bridge", 1010, 2340),
  at("summit", 560, 2500),
];
