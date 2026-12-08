export type LetterGrade = "A" | "B" | "C" | "D";

/** Minimum percent for each letter, best first; anything below the last row is D. Change here to retune. */
export const LETTER_GRADE_THRESHOLDS: ReadonlyArray<readonly [Exclude<LetterGrade, "D">, number]> = [
  ["A", 90],
  ["B", 75],
  ["C", 50],
];

export function letterGradeFromPercent(percent: number | null | undefined): LetterGrade | null {
  if (typeof percent !== "number" || !Number.isFinite(percent)) return null;
  return LETTER_GRADE_THRESHOLDS.find(([, min]) => percent >= min)?.[0] ?? "D";
}

/** Letter for a raw score on its own scale (e.g. 800/1000); null without a score. */
export function letterGradeFromScore(score: number | null | undefined, max: number | null | undefined) {
  if (typeof score !== "number") return null;
  return letterGradeFromPercent((score / (max && max > 0 ? max : 100)) * 100);
}
