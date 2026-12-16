// Rules of the roped mode. Each screen moves only its own climber. Of the mate it knows what the mate last told it,
// and the rope holds on to the ledge the mate stands on, never to the live position, so a slow network cannot jerk anybody.

export type MateState = {
  x: number;
  h: number;
  facing: 1 | -1;
  mode: "free" | "asked" | "hanging" | "carried";
  /** The last ledge the mate stood on. */
  ledge: number;
  /** The mate is on or above that ledge, so the rope can hold somebody who falls. */
  holds: boolean;
};

export type RopeMessage =
  | { type: "state"; state: MateState }
  /** The opening questions are answered: the pair is launched by the average. */
  | { type: "ready"; correct: number }
  /** A right answer pulls the hanging mate up to this ledge. */
  | { type: "pull"; ledge: number };

export type RopeLink = {
  /** Seconds since the start, the same on both screens: hazards and bridges follow it. */
  clock: () => number;
  send: (message: RopeMessage) => void;
};

export const ROPE = {
  /** Nobody climbs higher than this above the mate: about three jumps from ledge to ledge. */
  length: 400,
  /** A fall is caught this far below the lower one of the two ledges. */
  catchAfter: 200,
  climbSpeed: 300,
  /** Seconds between two position messages; a new ledge or mode is sent at once. */
  sendEvery: 0.2,
  /** Standing still this long means being carried, so one absent student cannot block the other. */
  idleAfter: 10,
  /** How long the first one to finish the opening questions waits for the other. */
  waitForMate: 30,
} as const;

/** Nobody can jump higher than this. */
export function ropeCeiling(mate: MateState, heights: readonly number[]): number {
  if (mate.mode === "carried") return Infinity;
  return (mate.mode === "hanging" ? mate.h : heights[mate.ledge]) + ROPE.length;
}

/** Does the rope stop this fall now? */
export function ropeCatches(climber: { h: number; vh: number }, ownLedge: number, mate: MateState, heights: readonly number[]): boolean {
  return mate.holds && mate.mode !== "carried" && climber.vh < 0 && climber.h < Math.min(heights[ownLedge], heights[mate.ledge]) - ROPE.catchAfter;
}
