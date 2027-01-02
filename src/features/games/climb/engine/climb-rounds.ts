// When questions appear and what the answers are worth. The server deals the questions, 3, 5 or 7 a round by the level the teacher chose: the sizes here match CLIMB.json there.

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

/** How hard the match is (owner, 02/01/2027): questions a round, and how much faster the obstacles run. */
export const LEVELS = {
  easy: { name: "Dễ", questions: ROUND.questions, tempo: 1 },
  normal: { name: "Thường", questions: 5, tempo: 1 },
  hard: { name: "Khó", questions: 7, tempo: 1.25 },
} as const;
export type LevelId = keyof typeof LEVELS;

/** Right answers of a round of any size as if it had three questions, so every level pays the same meters for the same share. */
export const inThrees = (correct: number, total: number) => (total > 0 ? (correct / total) * ROUND.questions : 0);

/** Hearts given back after the last one was lost: one per right answer, never more than a full row. */
export const heartsBack = (correct: number) => Math.min(ROUND.hearts, correct);

const START_METERS = [4, 12, 18, 24];
const QUICK_METERS = [0, 6, 12, 20];

/** Height in meters a START or QUICK round launches the player to; `correct` is out of three and may lie between two whole answers. */
export function launchMeters(kind: "START" | "QUICK", correct: number, current: number): number {
  const right = Math.min(ROUND.questions, Math.max(0, correct));
  const meters = kind === "START" ? START_METERS : QUICK_METERS;
  const low = Math.floor(right);
  const won = meters[low] + (meters[Math.min(ROUND.questions, low + 1)] - meters[low]) * (right - low);
  return kind === "START" ? won : current + won;
}

/** Ledge nearest to the target: never below `lowest`, never a cracked or fading one, which would drop the player again, and never the finish, which must be climbed. */
export function landingLedge(path: readonly { h: number; cracks?: boolean; fades?: number }[], target: number, lowest: number): number {
  const last = path.length - 2;
  let best = Math.min(lowest, last);
  for (let i = best; i <= last; i += 1) if (!path[i].cracks && path[i].fades === undefined && Math.abs(path[i].h - target) < Math.abs(path[best].h - target)) best = i;
  return best;
}
