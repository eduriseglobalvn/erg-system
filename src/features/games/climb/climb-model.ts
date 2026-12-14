import { ck } from "@/features/games/climb/climb-tokens";

/** A wrong question comes back after this many other questions (or at the end of a shorter queue). */
export const REQUEUE_AFTER = 3;

export type ClimbPhase = "PICK" | "CLIMB" | "SUMMIT";

export type ClimbState = {
  phase: ClimbPhase;
  climberId: string | null;
  /** Question ids still to master; the head is the one on screen. */
  queue: string[];
  total: number;
  /** Questions mastered = steps climbed. */
  altitude: number;
  streak: number;
  bestStreak: number;
  answered: number;
  /** Wrong attempts per question id. */
  wrong: Record<string, number>;
  /** Set between the answer and "Leo tiếp": the head question was just graded. */
  graded: { correct: boolean } | null;
};

export function initialClimbState(questionIds: readonly string[]): ClimbState {
  return { phase: "PICK", climberId: null, queue: [...questionIds], total: questionIds.length, altitude: 0, streak: 0, bestStreak: 0, answered: 0, wrong: {}, graded: null };
}

export function startClimb(state: ClimbState, climberId: string): ClimbState {
  return { ...state, climberId, phase: state.queue.length ? "CLIMB" : "SUMMIT" };
}

/** Grade the head question: a correct answer is one step up at once, a wrong one keeps the altitude. */
export function gradeAnswer(state: ClimbState, correct: boolean): ClimbState {
  const id = state.queue[0];
  if (state.phase !== "CLIMB" || state.graded || id === undefined) return state;
  const streak = correct ? state.streak + 1 : 0;
  return {
    ...state,
    graded: { correct },
    answered: state.answered + 1,
    altitude: state.altitude + (correct ? 1 : 0),
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    wrong: correct ? state.wrong : { ...state.wrong, [id]: (state.wrong[id] ?? 0) + 1 },
  };
}

/** After the feedback: drop a mastered question, send a missed one back down the queue. */
export function nextQuestion(state: ClimbState): ClimbState {
  if (!state.graded) return state;
  const [head, ...rest] = state.queue;
  const queue = state.graded.correct ? rest : [...rest.slice(0, REQUEUE_AFTER), head, ...rest.slice(REQUEUE_AFTER)];
  return { ...state, queue, graded: null, phase: queue.length ? "CLIMB" : "SUMMIT" };
}

/** Questions answered right the first time. */
export function firstTryCount(state: ClimbState): number {
  return state.altitude - Object.keys(state.wrong).filter((id) => !state.queue.includes(id)).length;
}

export type Climber = { id: string; name: string; climberId: string; altitude: number };

/** Share of the whole class's climb that is done, 0..1: the class reaches the top together. */
export function classProgress(altitudes: readonly number[], total: number): number {
  if (!altitudes.length || total <= 0) return 0;
  return altitudes.reduce((sum, a) => sum + Math.min(a, total), 0) / (altitudes.length * total);
}

/** 1-based place by altitude; players level with me do not push me down. */
export function placeOf(mine: number, others: readonly number[]): number {
  return 1 + others.filter((a) => a > mine).length;
}

// The trail zigzags from base camp to the summit, inside the mountain's outline (see ui/mountain.tsx).
export const TRAIL: readonly (readonly [number, number])[] = [[60, 560], [325, 480], [95, 400], [295, 320], [135, 245], [240, 175], [200, 95]];

const SEGMENTS = TRAIL.slice(1).map(([x, y], i) => Math.hypot(x - TRAIL[i][0], y - TRAIL[i][1]));
const TRAIL_LENGTH = SEGMENTS.reduce((sum, s) => sum + s, 0);

/** Point on the trail at `t` (0 = base camp, 1 = summit), in scene units. */
export function trailPoint(t: number): { x: number; y: number } {
  let left = Math.min(1, Math.max(0, t)) * TRAIL_LENGTH;
  for (let i = 0; i < SEGMENTS.length; i += 1) {
    if (left <= SEGMENTS[i] || i === SEGMENTS.length - 1) {
      const k = SEGMENTS[i] ? Math.min(1, left / SEGMENTS[i]) : 0;
      return { x: TRAIL[i][0] + (TRAIL[i + 1][0] - TRAIL[i][0]) * k, y: TRAIL[i][1] + (TRAIL[i + 1][1] - TRAIL[i][1]) * k };
    }
    left -= SEGMENTS[i];
  }
  return { x: TRAIL[0][0], y: TRAIL[0][1] };
}

/** Phone camera: how far (scene units) to slide the scene down so a climber at `y` stays inside a window `view` tall. */
export function cameraShift(y: number, view: number): number {
  const top = Math.min(ck.scene.height - view, Math.max(0, y - view * 0.6));
  return -top;
}
