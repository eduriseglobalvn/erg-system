// When questions appear and what the answers are worth. The server deals the questions: the sizes here match CLIMB.json there.

/** START opens the climb, HEARTS follows the last lost heart, FALL stops a deep fall, QUICK comes on a timer, PULL saves a roped mate. */
export type RoundKind = "START" | "HEARTS" | "FALL" | "QUICK" | "PULL";

export const questionsIn = (kind: RoundKind) => (kind === "PULL" ? 1 : ROUND.questions);

export const ROUND = {
  questions: 3,
  /** Seconds of climbing between two QUICK rounds, and how long it is announced. */
  quickEvery: 45,
  quickWarning: 5,
  hearts: 3,
  /** Seconds without harm after a blow, a round or a launch. */
  safeSeconds: 1.5,
  /** Falling this many meters below the last ledge opens a FALL round. */
  deepFall: 12,
  /** Seconds of climbing after a round in which a deep fall asks nothing: the player just lands lower. */
  fallEvery: 40,
  /** The swing game only: no right answer in its HEARTS round costs this many meters. */
  heartsDrop: 12,
} as const;

/** No right answer: the round is asked again, and nothing is paid. A wrong PULL is asked again by pressing pull. */
export const repeats = (kind: RoundKind, correct: number) => kind !== "PULL" && correct <= 0;

const START_METERS = [4, 12, 18, 24];
const QUICK_METERS = [0, 6, 12, 20];

/** Height in meters a START or QUICK round launches the player to. */
export function launchMeters(kind: "START" | "QUICK", correct: number, current: number): number {
  const right = Math.min(ROUND.questions, Math.max(0, correct));
  return kind === "START" ? START_METERS[right] : current + QUICK_METERS[right];
}

/** Ledge nearest to the target: never below `lowest`, never a cracked or fading one, which would drop the player again, and never the finish, which must be climbed. */
export function landingLedge(path: readonly { h: number; cracks?: boolean; fades?: number }[], target: number, lowest: number): number {
  const last = path.length - 2;
  let best = Math.min(lowest, last);
  for (let i = best; i <= last; i += 1) if (!path[i].cracks && path[i].fades === undefined && Math.abs(path[i].h - target) < Math.abs(path[best].h - target)) best = i;
  return best;
}
