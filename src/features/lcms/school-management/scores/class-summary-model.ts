import { buildTopicBoard, type ClassScoreBoard, isTestingAttempt, percentOf } from "@/features/lms/api/lms-class-score-board-api";

/** The two lines teachers read on the score sheet, on the 0–1000 scale. */
export const GOOD_SCORE = 800;
export const WEAK_SCORE = 500;
const BINS = [0, 400, 500, 600, 700, 800, 900] as const;

const mean = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null);

/**
 * The class at a glance, from its practice work: each student counts with their best score per topic, as in the «Cao nhất»
 * columns of the sheet below. Topics nobody has started are left out.
 */
export function classSummary(board: Pick<ClassScoreBoard, "attempts" | "students" | "topics">) {
  const { cellOf, columns } = buildTopicBoard({ attempts: board.attempts.filter((attempt) => !isTestingAttempt(attempt)), topics: board.topics });
  const scoreOf = (studentId: string, key: string) => {
    const cell = cellOf(studentId, key);
    const percent = cell ? percentOf(cell.best) : null;
    return percent === null ? null : percent * 10;
  };
  const started = columns.filter((column) => board.students.some((student) => cellOf(student.id, column.key)));
  const topics = started.map((column) => ({
    average: mean(board.students.flatMap((student) => scoreOf(student.id, column.key) ?? [])),
    label: column.topicNo ? `CĐ ${column.topicNo}` : column.title,
    title: column.title,
  }));
  const averages = board.students.flatMap((student) => mean(started.flatMap((column) => scoreOf(student.id, column.key) ?? [])) ?? []);
  const weakest = topics.reduce<(typeof topics)[number] | null>((low, topic) => (topic.average !== null && (low === null || topic.average < (low.average ?? 0)) ? topic : low), null);
  return {
    average: mean(averages),
    bins: BINS.map((from, i) => ({ count: averages.filter((value) => value >= from && value < (BINS[i + 1] ?? Number.POSITIVE_INFINITY)).length, from, label: i === 0 ? "< 400" : i === BINS.length - 1 ? "900+" : String(from) })),
    good: averages.filter((value) => value >= GOOD_SCORE).length,
    missing: started.reduce((sum, column) => sum + board.students.filter((student) => !cellOf(student.id, column.key)).length, 0),
    topics,
    weak: averages.filter((value) => value < WEAK_SCORE).length,
    weakest: topics.length > 1 ? weakest : null,
  };
}
