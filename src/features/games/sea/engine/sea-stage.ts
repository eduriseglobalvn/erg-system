// What the game tells its sea and what the sea tells back, the same for the 3D stage and the flat boards.
import type { SeaBoard } from "@/features/games/sea/engine/sea-view";

export type SeaScene = {
  mine: SeaBoard;
  /** The rival's sea the player looks at. */
  target: SeaBoard;
  /** Whose sea that is: with another rival a whole new sea comes up, and nothing is replayed. */
  targetId: string;
  /** Titles over the two seas. */
  names: { mine: string; target: string };
  /** The first square the player aims at, or null; the radar and the big shell reach over `reach` squares each way. */
  aim: number | null;
  reach: number;
  /** What the radar found in the target's sea: ship squares in the 3 x 3 from `cell` on. */
  scans: readonly { cell: number; count: number }[];
  /** Squares lightning struck this turn. */
  struck: { mine: readonly number[]; target: readonly number[] };
  /** The player has a shell to fire now. */
  armed: boolean;
  /** Something covers the sea: the water stands still, so a weak machine draws nothing behind it. */
  covered: boolean;
  /** The ships are being placed: only the player's own sea is there. `held`: the ship in hand, over the squares it would take. */
  placing: { held: { cells: readonly number[]; ok: boolean } | null } | null;
};

export type SeaStageEvents = {
  /** The pointer is over this square of the target's sea (null: over none). */
  onAim: (cell: number | null) => void;
  /** The player fires at this square. */
  onPick: (cell: number) => void;
  /** Pictures of the ships by length, for the dock. */
  onPictures: (pictures: Record<number, string>) => void;
  /** The graphics context is gone, or the machine draws too slowly: the flat boards take over. */
  onLost: () => void;
};

export type SeaStage = {
  /** New shots fly in and land, ships that went down sink, a new fleet replaces the old sea at once. */
  setScene: (scene: SeaScene) => void;
  /** The square of the player's own sea under a point of the page, or null. */
  cellAt: (clientX: number, clientY: number) => number | null;
  destroy: () => void;
};
