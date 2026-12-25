// What the game tells its sea and what the sea tells back, the same for the 3D stage and the flat boards.
import type { SeaBoard } from "@/features/games/sea/engine/sea-view";

export type SeaScene = {
  mine: SeaBoard;
  target: SeaBoard;
  /** Titles over the two seas. */
  names: { mine: string; target: string };
  /** The square the player aims at, or null. */
  aim: number | null;
  /** The player has a shell to fire now. */
  armed: boolean;
  /** Something covers the sea: the water stands still, so a weak machine draws nothing behind it. */
  covered: boolean;
};

export type SeaStageEvents = {
  /** The pointer is over this square of the target's sea (null: over none). */
  onAim: (cell: number | null) => void;
  /** The player fires at this square. */
  onPick: (cell: number) => void;
  /** The graphics context is gone, or the machine draws too slowly: the flat boards take over. */
  onLost: () => void;
};

export type SeaStage = {
  /** New shots fly in and land, ships that went down sink, a new fleet replaces the old sea at once. */
  setScene: (scene: SeaScene) => void;
  destroy: () => void;
};
