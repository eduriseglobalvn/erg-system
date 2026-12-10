// Pure detection rules for the student quiz integrity guard (BUG-036). Signals for the teacher, not proof:
// a phone photo of the screen cannot be detected at all, so these only flag automation and leaving the page.

/** First answers of two questions closer than this count as "too fast to have read the question". */
export const FAST_ANSWER_MS = 1500;
/** Clicks looked at together when checking for a machine-regular rhythm. */
export const UNIFORM_CLICK_WINDOW = 5;
/** A human's click intervals over seconds jitter by far more than this; an auto-clicker's do not. */
export const UNIFORM_MAX_STDDEV_MS = 30;
/** Ignore bursts (double taps, button mashing): only a steady rhythm slower than this is suspicious. */
export const UNIFORM_MIN_MEAN_MS = 250;

export type QuizIntegrityCounters = {
  focusLostCount: number;
  pasteBlockedCount: number;
  untrustedClickCount: number;
  fastAnswerCount: number;
  uniformClickCount: number;
};

export const EMPTY_INTEGRITY_COUNTERS: QuizIntegrityCounters = {
  focusLostCount: 0,
  pasteBlockedCount: 0,
  untrustedClickCount: 0,
  fastAnswerCount: 0,
  uniformClickCount: 0,
};

/** Number of consecutive first-answer gaps shorter than `minMs`. `times` are ascending timestamps (ms). */
export function countFastAnswers(times: readonly number[], minMs = FAST_ANSWER_MS): number {
  let fast = 0;
  for (let index = 1; index < times.length; index += 1) {
    if (times[index] - times[index - 1] < minMs) fast += 1;
  }
  return fast;
}

/** True when the last `window` clicks came at a near-constant interval (auto-clicker rhythm). */
export function hasUniformIntervals(
  times: readonly number[],
  window = UNIFORM_CLICK_WINDOW,
  maxStddevMs = UNIFORM_MAX_STDDEV_MS,
  minMeanMs = UNIFORM_MIN_MEAN_MS,
): boolean {
  if (window < 3 || times.length < window) return false;
  const recent = times.slice(-window);
  const gaps = recent.slice(1).map((time, index) => time - recent[index]);
  const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
  if (mean < minMeanMs) return false;
  const variance = gaps.reduce((sum, gap) => sum + (gap - mean) ** 2, 0) / gaps.length;
  return Math.sqrt(variance) <= maxStddevMs;
}

/** The client event sent with the final submit; the backend keeps `type` and the `result` map of each event. */
export function buildIntegrityEvent(counters: QuizIntegrityCounters, id: string, createdAt: string) {
  return { id, type: "integrity_summary", createdAt, result: { ...counters } };
}
