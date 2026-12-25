// What the game tells its beach and what the beach tells back, the same for the 3D stage and the flat one.
import type { DigData } from "@/features/games/game-types";

export type DigStage = {
  kind: "3d" | "2d";
  /** `origin`: the square the player just dug, where the sand starts to fall away; -1 for none. */
  setView: (view: DigData, origin: number) => void;
  /** The square the player points at; -1 for none. */
  setCursor: (cell: number) => void;
  destroy: () => void;
};

export type DigEvents = {
  /** The mouse is over a square, or left the beach (-1). */
  onHover: (cell: number) => void;
  /** A click on a square: the left button digs, the right one flags. */
  onPick: (cell: number, flag: boolean) => void;
};
