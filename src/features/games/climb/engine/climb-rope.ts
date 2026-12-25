// Rules of the roped mode, for two or three climbers. Each screen moves only its own climber. Of a mate it knows what the
// mate last told it, and the rope holds on to the ledge the mate stands on, never to the live position, so a slow network
// cannot jerk anybody.

const MATE_MODES = ["free", "asked", "hanging", "carried"] as const;

export type MateState = {
  x: number;
  h: number;
  facing: 1 | -1;
  mode: (typeof MATE_MODES)[number];
  /** The last ledge the mate stood on. */
  ledge: number;
  /** The mate is on or above that ledge, so the rope can hold somebody who falls. */
  holds: boolean;
  /** Right answers of the opening questions once they are done: the group is launched by the average. */
  opening: number | null;
  /** Who carries the mate. */
  by: string | null;
  /** The PET the mate climbs as ("species:level"); the knight without it. */
  pet?: string;
};

export type RopeMessage =
  | { type: "state"; state: MateState }
  /** A right answer pulls the hanging mates up to this ledge. */
  | { type: "pull"; ledge: number };

/** `away`: lost the connection, so the others go on without waiting. */
export type RopeMate = { id: string; away: boolean };

export type RopeLink = {
  me: string;
  mates: readonly RopeMate[];
  /** Seconds since the start, the same on every screen: hazards and bridges follow it. */
  clock: () => number;
  send: (message: RopeMessage) => void;
};

export const ROPE = {
  /** Nobody climbs higher than this above the lowest mate: about three jumps from ledge to ledge. */
  length: 400,
  /** A fall is caught this far below the lower one of the two ledges. */
  catchAfter: 200,
  climbSpeed: 300,
  /** Seconds between two position messages; a new ledge or mode is sent at once. */
  sendEvery: 0.2,
  /** Standing still this long means being carried, so one absent student cannot block the others. */
  idleAfter: 10,
  /** How long the first one to finish the opening questions waits for the others. */
  waitForMates: 30,
  /** How long somebody who comes back looks for a mate to ride on. */
  boardWithin: 2,
} as const;

/** Nobody can jump higher than this because of one mate; the lowest of these counts. */
export function ropeCeiling(mate: MateState, heights: readonly number[]): number {
  if (mate.mode === "carried") return Infinity;
  return (mate.mode === "hanging" ? mate.h : heights[mate.ledge]) + ROPE.length;
}

/** Does the rope to this mate stop this fall now? */
export function ropeCatches(climber: { h: number; vh: number }, ownLedge: number, mate: MateState, heights: readonly number[]): boolean {
  return mate.holds && mate.mode !== "carried" && climber.vh < 0 && climber.h < Math.min(heights[ownLedge], heights[mate.ledge]) - ROPE.catchAfter;
}

const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

/** What a mate's screen sent, or null when it is not a message of this game: it comes from another student's browser. */
export function readRopeMessage(value: unknown, ledges: number): RopeMessage | null {
  if (typeof value !== "object" || value === null) return null;
  const { type, ledge, state } = value as { type?: unknown; ledge?: unknown; state?: unknown };
  const isLedge = (no: unknown): no is number => isNumber(no) && Number.isInteger(no) && no >= 0 && no < ledges;
  if (type === "pull") return isLedge(ledge) ? { type, ledge } : null;
  if (type !== "state" || typeof state !== "object" || state === null) return null;
  const mate = state as Record<keyof MateState, unknown>;
  const mode = MATE_MODES.find((known) => known === mate.mode);
  if (!isNumber(mate.x) || !isNumber(mate.h) || !mode || !isLedge(mate.ledge)) return null;
  return {
    type,
    state: {
      x: mate.x,
      h: mate.h,
      facing: mate.facing === -1 ? -1 : 1,
      mode,
      ledge: mate.ledge,
      holds: mate.holds === true,
      opening: isNumber(mate.opening) ? mate.opening : null,
      by: typeof mate.by === "string" ? mate.by : null,
      ...(typeof mate.pet === "string" && mate.pet.length <= 24 ? { pet: mate.pet } : {}),
    },
  };
}
