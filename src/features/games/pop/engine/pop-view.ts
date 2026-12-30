// What the game hands a board to draw, the same for the 3D board and the flat one.
import type { PopPawn, PopTable } from "@/features/games/pop/engine/pop-model";
import type { Facing, PopSheet } from "@/features/games/pop/engine/pop-sheet";

/** A player as drawn right now: between two squares while walking. */
export type PawnShow = {
  pawn: PopPawn;
  x: number;
  y: number;
  facing: Facing;
  /** The side view mirrored: walking to the left. */
  flip: boolean;
  walking: boolean;
  me: boolean;
  sheet: PopSheet | null;
};

export type PopFrame = {
  table: PopTable;
  /** The shared game clock: balloons burst on it, a caught player is back on it. */
  t: number;
  /** Clock of the pictures, in ms. */
  ms: number;
  pawns: readonly PawnShow[];
  /** Squares with water on them and crates falling apart, each since `from` on the picture clock. */
  blasts: readonly { cell: number; from: number }[];
  breaking: readonly { cell: number; from: number }[];
  /** Grows whenever walls or crates change. */
  maze: number;
  /** Less motion was asked for: nothing bobs, pulses or spins. */
  calm: boolean;
};

export type PopView = {
  kind: "3d" | "2d";
  draw: (frame: PopFrame) => void;
  resize: () => void;
  /** One step cheaper to draw; false when there is nothing left to give up. */
  lower: () => boolean;
  destroy: () => void;
};

/** Room in CSS pixels for the line above the board (what is happening to the player) and the hint below it. */
export const HUD_ROOM = { top: 48, bottom: 44 } as const;
export const BREAK_MS = 260;
export const PUFF_FADE_MS = 240;

/** A number in 0..1 that is always the same for the same square and slot: scatter without a random state. */
export function scatter(cell: number, slot: number) {
  const x = Math.sin(cell * 127.1 + slot * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** 0..1..0 size of the water on a square: bursts open fast, stays, then shrinks away. */
export function puffSize(age: number, blastMs: number) {
  if (age < 0 || age > blastMs + PUFF_FADE_MS) return 0;
  const open = Math.min(1, age / 90);
  const close = age > blastMs ? 1 - (age - blastMs) / PUFF_FADE_MS : 1;
  return (1 - (1 - open) ** 2) * close;
}

/** 0 just dropped .. 1 about to pop. */
export const fuse = (at: number, t: number, fuseMs: number) => Math.min(1, Math.max(0, 1 - (at - t) / fuseMs));
