import type {
  ElearningClassLeaderboardQuery,
  ElearningClassLeaderboardQueryVariables,
  ElearningClassRanksQuery,
  ElearningClassRanksQueryVariables,
  ElearningLeaderboardClassesQuery,
  ElearningSetClassLeaderboardEnabledMutation,
  ElearningSetClassLeaderboardEnabledMutationVariables,
  ElearningSetMyLeaderboardHiddenMutation,
  ElearningSetMyLeaderboardHiddenMutationVariables,
  ElearningStudentClassLeaderboardQuery,
  ElearningStudentClassLeaderboardQueryVariables,
} from "@/lib/api/generated/graphql";
import { getDefaultTenantId, graphQlRequest, type GraphQlPortal } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import ClassLeaderboardDocument from "./class-leaderboard.graphql?raw";

export type ClassLeaderboard = ElearningClassLeaderboardQuery["elearning"]["classLeaderboard"];
type StudentBoardEntry = ElearningStudentClassLeaderboardQuery["elearning"]["studentClassLeaderboard"]["entries"][number];
type TeacherBoardEntry = ClassLeaderboard["entries"][number];
/** Teacher and admin boards carry the base fields; the student board adds tier, frame and period details (optional here). */
export type ClassLeaderboardEntry = TeacherBoardEntry & Partial<Omit<StudentBoardEntry, keyof TeacherBoardEntry>>;
export type ClassRankStudent = ElearningClassRanksQuery["elearning"]["classRanks"][number];
export type LeaderboardClass =ElearningLeaderboardClassesQuery["elearning"]["leaderboardClasses"][number];
export type LeaderboardPeriod = "WEEK" | "MONTH" | "TERM" | "COURSE";
export type LeaderboardScope = "CLASS" | "GRADE";

/** Teacher pages talk to the backend as "lms", Admin pages as "lcms"; the backend scopes classes by role. */
export const classLeaderboardKeys = {
  classes: (portal: GraphQlPortal, schoolId = "") => ["class-leaderboard", portal, "classes", schoolId] as const,
  board: (portal: GraphQlPortal, classId: string, period: LeaderboardPeriod, schoolId = "") => ["class-leaderboard", portal, "board", classId, period, schoolId] as const,
  student: (accountId: string, classId: string, period: LeaderboardPeriod, scope: LeaderboardScope) =>
    ["class-leaderboard", "student", accountId, classId, period, scope] as const,
  ranks: (portal: GraphQlPortal, classId: string, schoolId = "") => ["class-leaderboard", portal, "ranks", classId, schoolId] as const,
};

function isBoard(value: unknown): value is ClassLeaderboard {
  return isObject(value) && Array.isArray(value.entries);
}

/** The signed-in student's class (or whole grade) ranked by XP; `enabled: false` (no entries) once the teacher switches it off. */
export async function loadStudentClassLeaderboard(classId: string, period: LeaderboardPeriod, scope: LeaderboardScope, signal?: AbortSignal) {
  const tenantId = getDefaultTenantId();
  const response = await graphQlRequest<ElearningStudentClassLeaderboardQuery, ElearningStudentClassLeaderboardQueryVariables & Record<string, unknown>>({
    operationName: "ElearningStudentClassLeaderboard",
    portal: "elearning",
    query: ClassLeaderboardDocument,
    signal,
    tenantId,
    variables: { input: { classId: classId || null, period, scope, tenantId } },
  });
  return validateResponse(response, (value): value is ElearningStudentClassLeaderboardQuery =>
    isObject(value) && isObject(value.elearning) && isBoard(value.elearning.studentClassLeaderboard),
  "elearning.student-class-leaderboard").elearning.studentClassLeaderboard;
}

export async function loadLeaderboardClasses(portal: GraphQlPortal, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningLeaderboardClassesQuery>({
    operationName: "ElearningLeaderboardClasses",
    portal,
    query: ClassLeaderboardDocument,
    signal,
  });
  return validateResponse(response, (value): value is ElearningLeaderboardClassesQuery =>
    isObject(value) && isObject(value.elearning) && Array.isArray(value.elearning.leaderboardClasses),
  "elearning.leaderboard-classes").elearning.leaderboardClasses;
}

export async function loadClassLeaderboard(portal: GraphQlPortal, classId: string, period: LeaderboardPeriod, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningClassLeaderboardQuery, ElearningClassLeaderboardQueryVariables & Record<string, unknown>>({
    operationName: "ElearningClassLeaderboard",
    portal,
    query: ClassLeaderboardDocument,
    signal,
    variables: { input: { classId, period } },
  });
  return validateResponse(response, (value): value is ElearningClassLeaderboardQuery =>
    isObject(value) && isObject(value.elearning) && isBoard(value.elearning.classLeaderboard),
  "elearning.class-leaderboard").elearning.classLeaderboard;
}

/** Rank of every member of the class this season, with this week's XP, reasons and latest move (teachers and admins). */
export async function loadClassRanks(portal: GraphQlPortal, classId: string, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningClassRanksQuery, ElearningClassRanksQueryVariables & Record<string, unknown>>({
    operationName: "ElearningClassRanks",
    portal,
    query: ClassLeaderboardDocument,
    signal,
    variables: { input: { classId } },
  });
  return [...validateResponse(response, (value): value is ElearningClassRanksQuery =>
    isObject(value) && isObject(value.elearning) && Array.isArray(value.elearning.classRanks),
  "elearning.class-ranks").elearning.classRanks];
}

export async function setClassLeaderboardEnabled(portal: GraphQlPortal, classId: string, enabled: boolean) {
  return graphQlRequest<ElearningSetClassLeaderboardEnabledMutation, ElearningSetClassLeaderboardEnabledMutationVariables & Record<string, unknown>>({
    operationName: "ElearningSetClassLeaderboardEnabled",
    portal,
    query: ClassLeaderboardDocument,
    variables: { input: { classId, enabled } },
  });
}

/** A student hides themselves from classmates; they keep seeing their own rank. */
export async function setMyLeaderboardHidden(hidden: boolean) {
  const tenantId = getDefaultTenantId();
  return graphQlRequest<ElearningSetMyLeaderboardHiddenMutation, ElearningSetMyLeaderboardHiddenMutationVariables & Record<string, unknown>>({
    operationName: "ElearningSetMyLeaderboardHidden",
    portal: "elearning",
    query: ClassLeaderboardDocument,
    tenantId,
    variables: { input: { hidden, tenantId } },
  });
}
