// When questions appear and what the answers are worth. Pure rules: the game server takes these over once rooms exist.

/** START opens the climb, RETURN follows a fall to the ground, QUICK comes on a timer. */
export type RoundKind = "START" | "RETURN" | "QUICK";

export const ROUND = {
  questions: 3,
  /** Seconds of climbing between two QUICK rounds, and how long it is announced. */
  quickEvery: 45,
  quickWarning: 5,
  /** A wrong question comes back after this many others. */
  requeueAfter: 3,
} as const;

const START_METERS = [4, 12, 18, 24];
const QUICK_METERS = [0, 6, 12, 20];

/** Height in meters the player is launched to. Three wrong answers still bring back a quarter, so nobody is stuck at the bottom. */
export function launchMeters(kind: RoundKind, correct: number, position: { peak: number; current: number }): number {
  const right = Math.min(ROUND.questions, Math.max(0, correct));
  if (kind === "START") return START_METERS[right];
  if (kind === "QUICK") return position.current + QUICK_METERS[right];
  return position.peak * (0.25 + 0.25 * right);
}

/** Ledge nearest to the target: never below `lowest` and never the finish, which must be climbed. */
export function landingLedge(heights: readonly number[], target: number, lowest: number): number {
  const last = heights.length - 2;
  let best = Math.min(lowest, last);
  for (let i = best; i <= last; i += 1) if (Math.abs(heights[i] - target) < Math.abs(heights[best] - target)) best = i;
  return best;
}

/** The head of the deck was answered: right goes to the back, wrong returns soon. The deck never runs out. */
export function advanceDeck(deck: readonly string[], correct: boolean): string[] {
  const [head, ...rest] = deck;
  if (head === undefined) return [];
  if (correct) return [...rest, head];
  return [...rest.slice(0, ROUND.requeueAfter), head, ...rest.slice(ROUND.requeueAfter)];
}
