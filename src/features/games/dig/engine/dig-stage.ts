// What the game tells its beach and what the beach tells back, the same for the 3D stage and the flat one.
import type { DigData } from "@/features/games/game-types";

export type DigStage = {
  kind: "3d" | "2d";
  /** `held`: the square of the crab the player has picked up, shown over the cursor; -1 for none. */
  setView: (view: DigData, held: number) => void;
  /** The square the player points at; -1 for none. */
  setCursor: (cell: number) => void;
  destroy: () => void;
};

export type DigEvents = {
  /** The mouse is over a square, or left the beach (-1). */
  onHover: (cell: number) => void;
  /** A click on a square: the left button picks a crab up or puts it down, the right one puts it back. */
  onPick: (cell: number, back: boolean) => void;
};
