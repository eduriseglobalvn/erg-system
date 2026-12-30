import { compareStudentNames } from "@/domain/school/student-name-order";
import type { StudentProgressRow } from "@/features/lms/components/live-progress/progress-row";

export type ScoreTone = "error" | "warning" | "success";

/** Score as a 0..1 ratio on the row's own scale (800/1000 or a percentage); null before it is graded. */
export function scoreRatio(row: Pick<StudentProgressRow, "score" | "scoreMax">): number | null {
  if (typeof row.score !== "number") return null;
  return Math.max(0, Math.min(row.score / (row.scoreMax ?? 100), 1));
}

/** "9,5/10", "812/1000", "85/100": a decimal only on a small scale, where it counts. */
export function scoreOnScale({ score, scoreMax = 100 }: Pick<StudentProgressRow, "score" | "scoreMax">): string {
  return `${(score ?? 0).toLocaleString("vi-VN", { maximumFractionDigits: scoreMax < 100 ? 1 : 0, useGrouping: false })}/${scoreMax}`;
}

/** Đỏ dưới 50%, vàng từ 50% đến dưới 80%, xanh từ 80% (the "Đã nộp" tiles). */
export function scoreTone(ratio: number | null): ScoreTone | null {
  if (ratio === null) return null;
  return ratio < 0.5 ? "error" : ratio < 0.8 ? "warning" : "success";
}

/** Wrong answers in a row, counted back from the last answered question ("Sai 4 câu liền"). */
export function wrongStreak(marks: string | undefined): number {
  if (!marks) return 0;
  let end = marks.length - 1;
  while (end >= 0 && marks[end] === "-") end--;
  let streak = 0;
  while (end >= 0 && marks[end] === "w") { streak++; end--; }
  return streak;
}

export const countMarks = (marks: string | undefined, code: string) => (marks ? Array.from(marks).filter((c) => c === code).length : 0);

/** "Đã nộp" tiles: lowest score first, ungraded last, then by name. */
export function handedInByScore<T extends StudentProgressRow>(rows: readonly T[]): T[] {
  return rows
    .filter((row) => row.status === "completed")
    .sort((left, right) => (scoreRatio(left) ?? 2) - (scoreRatio(right) ?? 2) || compareStudentNames(left.name, right.name));
}

/** "Điểm trung bình" on the shared scale when every hand-in has the same one, else in percent. */
export function averageScoreLabel(rows: readonly StudentProgressRow[]): string {
  const graded = rows.filter((row) => row.status === "completed" && typeof row.score === "number");
  if (!graded.length) return "—";
  const scales = new Set(graded.map((row) => row.scoreMax ?? 100));
  if (scales.size === 1) {
    const max = [...scales][0];
    return scoreOnScale({ score: graded.reduce((sum, row) => sum + (row.score ?? 0), 0) / graded.length, scoreMax: max });
  }
  return `${Math.round((graded.reduce((sum, row) => sum + (scoreRatio(row) ?? 0), 0) / graded.length) * 100)}%`;
}

export type FeedEvent = { at: number; key: string; name: string; text: string };

/**
 * "Vừa xảy ra": what changed between two renders of the rows (hand-in, opened, left the tab, a new answer).
 * The page keeps the list from when it was opened; nothing is invented for the time before.
 */
export function feedEvents(previous: ReadonlyMap<string, StudentProgressRow>, rows: readonly StudentProgressRow[], at: number): FeedEvent[] {
  const out: FeedEvent[] = [];
  for (const row of rows) {
    const before = previous.get(row.id);
    if (!before) continue;
    const push = (text: string) => out.push({ at, key: `${row.id}:${at}:${out.length}`, name: row.name, text });
    if (row.status === "completed" && before.status !== "completed") {
      push(typeof row.score === "number" ? `nộp bài · ${scoreOnScale(row)}` : "nộp bài");
      continue;
    }
    if (row.status === "inprogress" && before.status === "notstarted") push("mở bài");
    if (row.presence === "away" && before.presence !== "away") push("rời tab");
    const answered = newlyAnswered(before.marks, row.marks);
    if (answered) push(`trả lời câu ${answered.number} · ${answered.code === "c" ? "đúng" : answered.code === "w" ? "sai" : "chờ chấm"}`);
  }
  return out;
}

function newlyAnswered(before: string | undefined, after: string | undefined) {
  // The first marks of a row come with the live snapshot, not from an answer just given.
  if (!after || !before) return null;
  for (let index = after.length - 1; index >= 0; index--) {
    if (after[index] !== "-" && (before?.[index] ?? "-") === "-") return { number: index + 1, code: after[index] };
  }
  return null;
}
