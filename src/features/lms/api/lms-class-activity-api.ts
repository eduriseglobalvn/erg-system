import { sortByStudentName } from "@/domain/school/student-name-order";
import { withTenant } from "@/features/lms/api/lms-graphql-shared";
import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";

/** Counts are inside the window; `seasonXp` is the school year's rank LP, `coins` the current wallet. */
export type ClassActivityStudent = {
  id: string;
  studentCode?: string | null;
  fullName?: string | null;
  assignmentAttempts: number;
  practiceAttempts: number;
  seasonXp: number;
  coins: number;
  lastActiveAt?: string | null;
};

/** One hand-in: an assignment attempt or a self-study (PRACTICE) one; `attemptNumber` counts over all time. */
export type ClassActivityRow = {
  attemptId: string;
  studentId: string;
  kind: string;
  assignmentId?: string | null;
  quizId?: string | null;
  title?: string | null;
  part?: number | null;
  attemptNumber: number;
  score?: number | null;
  maxScore?: number | null;
  percent?: number | null;
  startedAt?: string | null;
  submittedAt?: string | null;
  durationSeconds?: number | null;
  xp?: number | null;
  coins?: number | null;
};

export type ClassActivity = {
  classId: string;
  from: string;
  to: string;
  students: ClassActivityStudent[];
  /** Newest first. */
  rows: ClassActivityRow[];
  truncated: boolean;
};

type ClassActivityInput = { classId: string; tenantId?: string };

const LmsClassActivityDocument = `
query LmsClassActivity($input: ClassActivityInput!) {
  lms {
    classActivity(input: $input) {
      classId
      from
      to
      truncated
      students { id studentCode fullName assignmentAttempts practiceAttempts seasonXp coins lastActiveAt }
      rows {
        attemptId studentId kind assignmentId quizId title part attemptNumber
        score maxScore percent startedAt submittedAt durationSeconds xp coins
      }
    }
  }
}
`;

export const classActivityKey = (classId?: string) => ["lms", "class-activity", classId] as const;

/** The class's hand-ins of the last 60 days (the server's default window). */
export async function loadClassActivity(classId: string, signal?: AbortSignal) {
  const response = await graphQlRequest<{ lms: { classActivity: ClassActivity } }, { input: ClassActivityInput }>({
    operationName: "LmsClassActivity",
    portal: "lms",
    query: LmsClassActivityDocument,
    signal,
    tenantId: getDefaultTenantId(),
    variables: { input: withTenant<ClassActivityInput>({ classId }) },
  });
  const activity = validateResponse(
    response,
    (value): value is { lms: { classActivity: ClassActivity } } =>
      isObject(value) && isObject(value.lms) && isObject(value.lms.classActivity)
      && Array.isArray(value.lms.classActivity.students) && Array.isArray(value.lms.classActivity.rows),
    "lms.class-activity",
  ).lms.classActivity;
  return { ...activity, students: sortByStudentName(activity.students, (student) => student.fullName || student.studentCode) };
}
