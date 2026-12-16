// When questions appear and what the answers are worth. Pure rules: the game server takes these over once rooms exist.

/** START opens the climb, HEARTS follows the last lost heart, FALL stops a deep fall, QUICK comes on a timer, PULL saves a roped mate. */
export type RoundKind = "START" | "HEARTS" | "FALL" | "QUICK" | "PULL";

export const questionsIn = (kind: RoundKind) => (kind === "PULL" ? 1 : ROUND.questions);

export const ROUND = {
  questions: 3,
  /** Seconds of climbing between two QUICK rounds, and how long it is announced. */
  quickEvery: 45,
  quickWarning: 5,
  /** A wrong question comes back after this many others. */
  requeueAfter: 3,
  hearts: 3,
  /** Seconds without harm after a blow, a round or a launch. */
  safeSeconds: 1.5,
  /** Falling this many meters below the last ledge opens a FALL round. */
  deepFall: 12,
  /** No right answer in a HEARTS round: one heart, and this many meters down. */
  heartsDrop: 12,
} as const;

const START_METERS = [4, 12, 18, 24];
const QUICK_METERS = [0, 6, 12, 20];

/** Height in meters a START or QUICK round launches the player to. */
export function launchMeters(kind: "START" | "QUICK", correct: number, current: number): number {
  const right = Math.min(ROUND.questions, Math.max(0, correct));
  return kind === "START" ? START_METERS[right] : current + QUICK_METERS[right];
}

/** Ledge nearest to the target: never below `lowest`, never a cracked one, which would drop the player again, and never the finish, which must be climbed. */
export function landingLedge(path: readonly { h: number; cracks?: boolean }[], target: number, lowest: number): number {
  const last = path.length - 2;
  let best = Math.min(lowest, last);
  for (let i = best; i <= last; i += 1) if (!path[i].cracks && Math.abs(path[i].h - target) < Math.abs(path[best].h - target)) best = i;
  return best;
}

/** The head of the deck was answered: right goes to the back, wrong returns soon. The deck never runs out. */
export function advanceDeck(deck: readonly string[], correct: boolean): string[] {
  const [head, ...rest] = deck;
  if (head === undefined) return [];
  if (correct) return [...rest, head];
  return [...rest.slice(0, ROUND.requeueAfter), head, ...rest.slice(ROUND.requeueAfter)];
}
