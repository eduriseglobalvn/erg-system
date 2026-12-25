// What the game tells its board and what the board can do, the same for the 3D stage and the flat one.

/** The PET a player walks the board with: species and stage name the art. */
export type StagePet = { species: string; stage: number };
/** A player's piece. `seat` is the place at the table: it picks the colour, and the shape when there is no PET. */
export type StageToken = { id: string; seat: number; pos: number; me: boolean; away: boolean; pet: StagePet | null };
/** `plots`: square to the seat that owns it and how far it is built. `active`: whose turn it is; the camera follows that piece. */
export type StageView = { tokens: readonly StageToken[]; plots: Readonly<Record<number, { seat: number; level: number; rent: number }>>; active: string | null };

export const EMPTY_VIEW: StageView = { tokens: [], plots: {}, active: null };

export type TownStage = {
  kind: "3d" | "2d";
  /** Pieces walk to their squares, buildings appear, grow and go. */
  setView: (view: StageView) => void;
  /** Throws the dice; resolves when they lie still. */
  roll: (dice: readonly [number, number]) => Promise<void>;
  destroy: () => void;
};

/** Where pieces that share a square stand, by seat, as fractions of a square from its middle. */
export const seatOffset = (seat: number) => ({ dx: ((seat % 3) - 1) * 0.27, dz: (Math.floor((seat % 6) / 3) - 0.5) * 0.3 + 0.12 });

/** Steps a piece takes from one square to another: forwards, or back when that is much the shorter way (a card, the bus). */
export function stepsBetween(from: number, to: number, count: number): number[] {
  const forward = (to - from + count) % count;
  const back = forward > count * 0.6;
  const steps = back ? count - forward : forward;
  return Array.from({ length: steps }, (_, index) => (from + (back ? -1 : 1) * (index + 1) + count) % count);
}
