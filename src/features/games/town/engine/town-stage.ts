// What the game tells its board and what the board can do, the same for the 3D stage and the flat one.

/** A player's piece. `seat` is the place at the table: it picks colour and shape. */
export type StageToken = { id: string; seat: number; pos: number; me: boolean; away: boolean };
/** `owners`: square to the seat that owns it. */
export type StageView = { tokens: readonly StageToken[]; owners: Readonly<Record<number, number>> };

export type TownStage = {
  kind: "3d" | "2d";
  /** Pieces walk to their squares, houses appear and go. */
  setView: (view: StageView) => void;
  /** Throws the dice; resolves when they lie still. */
  roll: (dice: readonly [number, number]) => Promise<void>;
  /** Resolves once nothing moves any more. */
  settled: () => Promise<void>;
  destroy: () => void;
};

/** Where pieces that share a square stand, by seat, as fractions of a square from its middle. */
export const seatOffset = (seat: number) => ({ dx: ((seat % 3) - 1) * 0.27, dz: (Math.floor((seat % 6) / 3) - 0.5) * 0.3 + 0.12 });

/** Steps a piece takes from one square to another: forwards, or back for the short way a card sends it. */
export function stepsBetween(from: number, to: number, count: number): number[] {
  const forward = (to - from + count) % count;
  const back = forward > 14;
  const steps = back ? count - forward : forward;
  return Array.from({ length: steps }, (_, index) => (from + (back ? -1 : 1) * (index + 1) + count) % count);
}
