import { sortByStudentName } from "@/domain/school/student-name-order";
import { withTenant } from "@/features/lms/api/lms-graphql-shared";
import { apiRequest } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";

export type ScoreBoardStudent = { id: string; studentCode?: string | null; fullName?: string | null };

/** One handed-in attempt of the class; `topicId` is set when the quiz belongs to a single topic. */
export type ScoreBoardAttempt = {
  id: string;
  studentId: string;
  assignmentId: string;
  assignmentTitle?: string | null;
  quizId?: string | null;
  quizTitle?: string | null;
  topicId?: string | null;
  topicName?: string | null;
  score?: number | null;
  maxScore?: number | null;
  percent?: number | null;
  status?: string | null;
  startedAt?: string | null;
  submittedAt?: string | null;
  durationSeconds?: number | null;
  /** training or testing (owner rule 02/12/2026). */
  assignmentKind?: string | null;
};

/** A curriculum topic of the class, in curriculum order, listed before anyone attempts it. */
export type ScoreBoardTopic = { id: string; code?: string | null; name: string };
export type StudentRemark = { studentId: string; remark: string; version: number; updatedAt: string };

export type ClassScoreBoard = {
  classId: string;
  className?: string | null;
  students: ScoreBoardStudent[];
  attempts: ScoreBoardAttempt[];
  truncated: boolean;
  topics: ScoreBoardTopic[];
  remarks: StudentRemark[];
};

const LmsClassScoreBoardDocument = `
query LmsClassScoreBoard($input: ClassScoreBoardInput!) {
  lms {
    classScoreBoard(input: $input) {
      classId
      className
      truncated
      students { id studentCode fullName }
      topics { id code name }
      remarks { studentId remark version updatedAt }
      attempts {
        id studentId assignmentId assignmentTitle quizId quizTitle topicId topicName
        score maxScore percent status startedAt submittedAt durationSeconds assignmentKind
      }
    }
  }
}
`;

export async function loadClassScoreBoard(classId: string, signal?: AbortSignal) {
  const response = await graphQlRequest<{ lms: { classScoreBoard: ClassScoreBoard } }, { input: { classId: string; tenantId?: string } }>({
    operationName: "LmsClassScoreBoard",
    portal: "lms",
    query: LmsClassScoreBoardDocument,
    signal,
    tenantId: getDefaultTenantId(),
    variables: { input: withTenant<{ classId: string; tenantId?: string }>({ classId }) },
  });
  const board = validateResponse(
    response,
    (value): value is { lms: { classScoreBoard: ClassScoreBoard } } =>
      isObject(value) && isObject(value.lms) && isObject(value.lms.classScoreBoard)
      && Array.isArray(value.lms.classScoreBoard.students) && Array.isArray(value.lms.classScoreBoard.attempts),
    "lms.class-score-board",
  ).lms.classScoreBoard;
  return { ...board, students: sortByStudentName(board.students, (student) => student.fullName || student.studentCode) };
}

const LmsUpsertClassStudentRemarkDocument = `
mutation LmsUpsertClassStudentRemark($input: UpsertClassStudentRemarkInput!) {
  upsertClassStudentRemark(input: $input) { studentId remark version updatedAt }
}
`;

type RemarkInput = { classId: string; studentId: string; remark: string; expectedVersion: number; tenantId?: string };

/** Saves the teacher's remark on one student; `expectedVersion` 0 when the student has none yet. */
export async function upsertClassStudentRemark(input: RemarkInput) {
  const response = await graphQlRequest<{ upsertClassStudentRemark: StudentRemark }, { input: RemarkInput }>({
    operationName: "LmsUpsertClassStudentRemark",
    portal: "lms",
    query: LmsUpsertClassStudentRemarkDocument,
    tenantId: getDefaultTenantId(),
    variables: { input: withTenant<RemarkInput>(input) },
  });
  return validateResponse(
    response,
    (value): value is { upsertClassStudentRemark: StudentRemark } => isObject(value) && isObject(value.upsertClassStudentRemark),
    "lms.class-student-remark-upsert",
  ).upsertClassStudentRemark;
}

/** One handed-in attempt in a student's attempt log. */
export type AttemptLogEntry = { attemptId: string; number: number; correctCount?: number | null; totalQuestions?: number | null };
export type AttemptLog = { assignmentId: string; studentId: string; kind: string; attemptCount: number; attempts: AttemptLogEntry[] };

/** A student's handed-in attempts on one assignment (teacher read, class-scoped on the server). */
export async function loadAttemptLog(assignmentId: string, studentId: string) {
  const log = await apiRequest<AttemptLog>(API_ENDPOINTS.lms.assignmentHandedInAttempts(assignmentId, studentId), { portal: "lms" });
  return validateResponse(log, (value): value is AttemptLog => isObject(value) && Array.isArray(value.attempts), "lms.attempt-log");
}

/** `topicNo`: the topic's place in the curriculum ("Chủ đề n"), for the class's curriculum topics only. */
export type ScoreBoardColumn = { key: string; title: string; byTopic: boolean; maxScore: number | null; topicNo?: number };
/** Kiểm tra (one attempt, one score) as opposed to Luyện tập; the sheet shows the two kinds apart (owner rule 07/12/2026). */
export const isTestingAttempt = (attempt: ScoreBoardAttempt) => attempt.assignmentKind?.toLowerCase() === "testing";
/** `tieMinutes`: set when the best attempt won a tie on score by being quicker; the minutes it took. `list`: oldest first. */
export type ScoreBoardCell = {
  best: ScoreBoardAttempt; latest: ScoreBoardAttempt; attempts: number; tieMinutes: number | null; list: ScoreBoardAttempt[];
};

const REVIEW_STATES = new Set(["needs_review", "review_required"]);
export const awaitsGrading = (attempt: ScoreBoardAttempt) => REVIEW_STATES.has((attempt.status ?? "").toLowerCase());
export const attemptMinutes = (attempt: ScoreBoardAttempt) =>
  attempt.durationSeconds === null || attempt.durationSeconds === undefined ? null : Math.max(1, Math.round(attempt.durationSeconds / 60));

const columnKey = (attempt: ScoreBoardAttempt) => (attempt.topicId ? `topic:${attempt.topicId}` : `assignment:${attempt.assignmentId}`);
const time = (value?: string | null) => (value ? Date.parse(value) || 0 : 0);
const seconds = (attempt: ScoreBoardAttempt) => attempt.durationSeconds ?? Number.POSITIVE_INFINITY;

/** The attempt's score on the 0–100 scale every column shares, so quizzes with different maximums compare. */
export function percentOf(attempt: ScoreBoardAttempt): number | null {
  if (attempt.percent !== null && attempt.percent !== undefined) return attempt.percent;
  if (attempt.score === null || attempt.score === undefined || !attempt.maxScore) return null;
  return (attempt.score / attempt.maxScore) * 100;
}

/**
 * The "by topic" board (owner rule 18/11): one column per topic, or per quiz when the quiz is not of a single topic.
 * The class's curriculum topics come first, in curriculum order, even before anyone attempts them.
 * A cell keeps the highest score (on the 0–100 scale) and the most recent attempt; equal highest scores go to the quicker attempt.
 */
export function buildTopicBoard(board: Pick<ClassScoreBoard, "attempts"> & { topics?: readonly ScoreBoardTopic[] }) {
  const columns = new Map<string, ScoreBoardColumn>();
  const cells = new Map<string, ScoreBoardCell>();
  (board.topics ?? []).forEach((topic, index) => {
    columns.set(`topic:${topic.id}`, { key: `topic:${topic.id}`, byTopic: true, maxScore: null, title: topic.name, topicNo: index + 1 });
  });
  const seen = new Set<string>();
  // oldest first, so columns appear in the order the class first met them
  for (const attempt of [...board.attempts].sort((a, b) => time(a.submittedAt) - time(b.submittedAt))) {
    const key = columnKey(attempt);
    const column = columns.get(key);
    const maxScore = attempt.maxScore ?? null;
    if (!column) {
      // re-assigning a package makes a separate assignment "… 2" (owner rule 02/12/2026), so it gets its own column
      const title = (attempt.topicId ? attempt.topicName : attempt.assignmentTitle) || attempt.quizTitle || "Bài tập";
      columns.set(key, { key, byTopic: Boolean(attempt.topicId), maxScore, title });
    } else if (!seen.has(key)) {
      column.maxScore = maxScore; // a curriculum column learns its scale from its first attempt
    } else if (column.maxScore !== maxScore) {
      column.maxScore = null; // attempts on different scales: the header cannot name one
    }
    seen.add(key);
    const cellKey = `${attempt.studentId}|${key}`;
    const cell = cells.get(cellKey);
    if (!cell) {
      cells.set(cellKey, { best: attempt, latest: attempt, attempts: 1, tieMinutes: null, list: [attempt] });
      continue;
    }
    cell.attempts += 1;
    cell.list.push(attempt);
    if (time(attempt.submittedAt) >= time(cell.latest.submittedAt)) cell.latest = attempt;
    const score = percentOf(attempt) ?? 0;
    const bestScore = percentOf(cell.best) ?? 0;
    if (score > bestScore) {
      cell.best = attempt;
      cell.tieMinutes = null;
    } else if (score === bestScore) {
      if (seconds(attempt) < seconds(cell.best)) cell.best = attempt;
      cell.tieMinutes = attemptMinutes(cell.best);
    }
  }
  return { columns: [...columns.values()], cellOf: (studentId: string, key: string) => cells.get(`${studentId}|${key}`) };
}

/** A score as every board shows it: whole when it is whole, else one decimal with a comma; no thousands dot ("1000", as in the topic sheet). */
export function scoreText(value?: number | null) {
  if (value === null || value === undefined) return "–";
  return (Math.round(value * 10) / 10).toLocaleString("vi-VN", { maximumFractionDigits: 1, useGrouping: false });
}
