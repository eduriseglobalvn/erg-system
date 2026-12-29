// What the game tells its board and what the board can do, the same for the 3D stage and the flat one.
import type { Insets } from "@/features/games/town/engine/town-view";

/** The PET a player walks the board with; `stage` is its level, which only makes it a little larger. */
export type StagePet = { species: string; stage: number };
export type Mood = "idle" | "think" | "cheer" | "sad";
/** A player's piece. `via`: the square the dice led to, when something there sent the piece on to `pos`. */
export type StageToken = { id: string; seat: number; pos: number; via: number | null; me: boolean; away: boolean; detained: boolean; mood: Mood; pet: StagePet };
/** `plots`: square to the seat that owns it, how far it is built and what a visitor pays. */
export type StageView = { tokens: readonly StageToken[]; plots: Readonly<Record<number, { seat: number; level: number; rent: number }>> };

export const EMPTY_VIEW: StageView = { tokens: [], plots: {} };

/** The PETs of players who have none, by seat. */
export const SPARE_PETS = ["shiba", "meo", "cu", "tho"] as const;

export type TownStage = {
  kind: "3d" | "2d";
  /** Pieces walk to their squares, buildings appear, grow and go. */
  setView: (view: StageView) => void;
  /** What the screens cover: the board takes the rest. */
  setInsets: (insets: Insets) => void;
  /** Throws the player's dice; resolves when they lie still. */
  roll: (dice: readonly [number, number]) => Promise<void>;
  /** Coins fly from a player to another; null is the bank, in the middle of the board. */
  pay: (from: string | null, to: string | null) => void;
  destroy: () => void;
};
