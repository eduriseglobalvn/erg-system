import { formatViNumber } from "@/domain/student-tier/tiers";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { countedScore10, countedTen, shortDateTime } from "@/features/elearning/student-dashboard/utils/assignment-board";

export type ScorePoint = { id: string; title: string; day: string; when: string; ten: number; score: string; correct: string };
export type ScoreTrend = { points: ScorePoint[]; average: number; averageLabel: string; direction: "up" | "down" | "flat"; primary: string; secondary: string };

const RECENT = 3;
/** Under 0,3 điểm apart counts as "giữ đều": one careless question should not read as a slide. */
const STEP = 0.3;
const GOOD = 8;
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const one = (value: number) => formatViNumber(Math.round(value * 10) / 10);

/**
 * Scores in hand-in order (oldest first) with a plain sentence on where they are heading:
 * the 3 latest hand-ins against the ones before. Null under 2 scored hand-ins, where there is no change to show.
 */
export function scoreTrend(items: StudentDashboardAssignment[]): ScoreTrend | null {
  const scored = items
    .filter((a) => countedTen(a) !== null && a.submittedAt && !Number.isNaN(Date.parse(a.submittedAt)))
    .sort((a, b) => Date.parse(a.submittedAt!) - Date.parse(b.submittedAt!));
  if (scored.length < 2) return null;
  const points = scored.map((a) => ({
    correct: a.correctCount != null && a.totalQuestions ? `Đúng ${a.correctCount}/${a.totalQuestions} câu` : "",
    day: shortDateTime(a.submittedAt).slice(0, 5),
    id: a.id,
    score: countedScore10(a),
    ten: Math.round(countedTen(a)! * 100) / 100,
    title: a.title,
    when: shortDateTime(a.submittedAt),
  }));
  const tens = points.map((point) => point.ten);
  const average = mean(tens);
  // With few hand-ins the "before" side is everything except the latest one.
  const recentCount = Math.min(RECENT, tens.length - 1);
  const recent = mean(tens.slice(-recentCount));
  const before = mean(tens.slice(0, -recentCount));
  const direction = recent - before >= STEP ? "up" : before - recent >= STEP ? "down" : "flat";
  // Still from 8 up: a small step down from a very good start is no reason to worry a student.
  const stillGood = direction === "down" && recent >= GOOD;
  const recentLabel = recentCount > 1 ? `${recentCount} bài gần nhất trung bình ${one(recent)} điểm` : `Bài gần nhất ${one(recent)} điểm`;
  return {
    average,
    averageLabel: one(average),
    direction: stillGood ? "flat" : direction,
    points,
    primary: direction === "up" ? "Điểm của em đang tăng" : stillGood ? "Điểm của em vẫn ở mức tốt" : direction === "down" ? "Điểm của em đang giảm" : "Điểm của em đang giữ đều",
    secondary: direction === "flat"
      ? `Trung bình ${one(average)} điểm qua ${tens.length} bài.`
      : `${recentLabel}, các bài trước đó ${one(before)}.${direction === "down" && !stillGood ? " Vào Tự ôn luyện lại chủ đề còn yếu nhé." : ""}`,
  };
}
