// What a picture of the minefield can do, in 3D or flat: both are told the same things and tell the same things back.
import type { DigData } from "@/features/games/game-types";

/** Another player on the same field: a square and a colour that stays theirs. */
export type DigMark = { at: number; tint: number; name: string };

export type DigStage = {
  kind: "2d" | "3d";
  setView: (view: DigData) => void;
  setCrowd: (marks: readonly DigMark[]) => void;
  destroy: () => void;
};

export type DigEvents = {
  /** The player clicked a square; the game decides whether that is a step. */
  onStep: (cell: number) => void;
};
