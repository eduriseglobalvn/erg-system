import type {
  ElearningClassLeaderboardQuery,
  ElearningClassLeaderboardQueryVariables,
  ElearningClassRanksQuery,
  ElearningClassRanksQueryVariables,
  ElearningControlRankSeriesMutation,
  ElearningControlRankSeriesMutationVariables,
  ElearningDeleteRankEventMutation,
  ElearningDeleteRankEventMutationVariables,
  ElearningDeleteRankResetMutation,
  ElearningDeleteRankResetMutationVariables,
  ElearningLeaderboardClassesQuery,
  ElearningPetRosterQuery,
  ElearningPetRosterQueryVariables,
  ElearningRankSettingsQuery,
  ElearningSetRankPauseMutation,
  ElearningSetRankPauseMutationVariables,
  ElearningSaveRankEventMutation,
  ElearningSaveRankEventMutationVariables,
  ElearningSaveRankResetMutation,
  ElearningSaveRankResetMutationVariables,
  ElearningSetClassLeaderboardEnabledMutation,
  ElearningSetClassLeaderboardEnabledMutationVariables,
  ElearningSetMyLeaderboardHiddenMutation,
  ElearningSetMyLeaderboardHiddenMutationVariables,
  ElearningStudentClassLeaderboardQuery,
  ElearningStudentClassLeaderboardQueryVariables,
  ElearningStudentRankHistoryQuery,
  ElearningStudentRankHistoryQueryVariables,
  RankEventInput,
  RankResetInput,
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
export type StudentRankHistory = ElearningStudentRankHistoryQuery["elearning"]["studentRankHistory"];
export type PetRosterStudent = ElearningPetRosterQuery["elearning"]["petRoster"][number];
export type RankSettings = ElearningRankSettingsQuery["elearning"]["rankSettings"];
export type LeaderboardPeriod = "WEEK" | "MONTH" | "TERM" | "COURSE";
export type LeaderboardScope = "CLASS" | "GRADE";

/** Teacher pages talk to the backend as "lms", Admin pages as "lcms"; the backend scopes classes by role. */
export const classLeaderboardKeys = {
  classes: (portal: GraphQlPortal, schoolId = "") => ["class-leaderboard", portal, "classes", schoolId] as const,
  board: (portal: GraphQlPortal, classId: string, period: LeaderboardPeriod, schoolId = "") => ["class-leaderboard", portal, "board", classId, period, schoolId] as const,
  student: (accountId: string, classId: string, period: LeaderboardPeriod, scope: LeaderboardScope) =>
    ["class-leaderboard", "student", accountId, classId, period, scope] as const,
  ranks: (portal: GraphQlPortal, classId: string, schoolId = "") => ["class-leaderboard", portal, "ranks", classId, schoolId] as const,
  history: (portal: GraphQlPortal, classId: string, studentId: string) => ["class-leaderboard", portal, "history", classId, studentId] as const,
  pets: (portal: GraphQlPortal, classId: string | null, schoolId = "") => ["class-leaderboard", portal, "pets", classId, schoolId] as const,
  settings: (portal: GraphQlPortal) => ["class-leaderboard", portal, "rank-settings"] as const,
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
    optionalFields: ["academicYear", "schoolName"],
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

/** Every XP gain and loss, promotion and demotion of one student this season, with reasons (teachers of the class and admins). */
export async function loadStudentRankHistory(portal: GraphQlPortal, classId: string, studentId: string, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningStudentRankHistoryQuery, ElearningStudentRankHistoryQueryVariables & Record<string, unknown>>({
    operationName: "ElearningStudentRankHistory",
    portal,
    query: ClassLeaderboardDocument,
    signal,
    variables: { input: { classId, studentId } },
  });
  return validateResponse(response, (value): value is ElearningStudentRankHistoryQuery =>
    isObject(value) && isObject(value.elearning) && isObject(value.elearning.studentRankHistory) && Array.isArray(value.elearning.studentRankHistory.changes),
  "elearning.student-rank-history").elearning.studentRankHistory;
}

/** PETs hatched by the students of one class, or (null) by every student who has one in the classes the caller manages. */
export async function loadPetRoster(portal: GraphQlPortal, classId: string | null, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningPetRosterQuery, ElearningPetRosterQueryVariables & Record<string, unknown>>({
    operationName: "ElearningPetRoster",
    portal,
    query: ClassLeaderboardDocument,
    signal,
    variables: { classId },
  });
  return validateResponse(response, (value): value is ElearningPetRosterQuery =>
    isObject(value) && isObject(value.elearning) && Array.isArray(value.elearning.petRoster),
  "elearning.pet-roster").elearning.petRoster;
}

/** Season resets (with their announcement) and XP events set by the admin. */
export async function loadRankSettings(portal: GraphQlPortal, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningRankSettingsQuery>({
    operationName: "ElearningRankSettings",
    portal,
    query: ClassLeaderboardDocument,
    signal,
  });
  return validateResponse(response, (value): value is ElearningRankSettingsQuery =>
    isObject(value) && isObject(value.elearning) && isObject(value.elearning.rankSettings) && Array.isArray(value.elearning.rankSettings.events),
  "elearning.rank-settings").elearning.rankSettings;
}

export async function saveRankReset(portal: GraphQlPortal, input: RankResetInput) {
  return graphQlRequest<ElearningSaveRankResetMutation, ElearningSaveRankResetMutationVariables & Record<string, unknown>>({
    operationName: "ElearningSaveRankReset", portal, query: ClassLeaderboardDocument, variables: { input },
  });
}

export async function deleteRankReset(portal: GraphQlPortal, startsOn: string) {
  return graphQlRequest<ElearningDeleteRankResetMutation, ElearningDeleteRankResetMutationVariables & Record<string, unknown>>({
    operationName: "ElearningDeleteRankReset", portal, query: ClassLeaderboardDocument, variables: { startsOn },
  });
}

export async function saveRankEvent(portal: GraphQlPortal, input: RankEventInput) {
  return graphQlRequest<ElearningSaveRankEventMutation, ElearningSaveRankEventMutationVariables & Record<string, unknown>>({
    operationName: "ElearningSaveRankEvent", portal, query: ClassLeaderboardDocument, variables: { input },
  });
}

export async function deleteRankEvent(portal: GraphQlPortal, id: string) {
  return graphQlRequest<ElearningDeleteRankEventMutation, ElearningDeleteRankEventMutationVariables & Record<string, unknown>>({
    operationName: "ElearningDeleteRankEvent", portal, query: ClassLeaderboardDocument, variables: { id },
  });
}

/** Pauses (or resumes) the whole rank or PET for the tenant; nothing in the window is gained or lost. */
export async function setRankPause(portal: GraphQlPortal, scope: "RANK" | "PET", paused: boolean) {
  return graphQlRequest<ElearningSetRankPauseMutation, ElearningSetRankPauseMutationVariables & Record<string, unknown>>({
    operationName: "ElearningSetRankPause", portal, query: ClassLeaderboardDocument, variables: { scope, paused },
  });
}

/** A teacher of the class (or an admin) ends the student's promotion series (CANCEL) or counts one win by hand (WIN). expected* is the series the screen shows: the server refuses with a conflict if it moved. */
export async function controlRankSeries(portal: GraphQlPortal, input: { classId: string; studentId: string; action: "CANCEL" | "WIN"; reason: string; expectedWins: number; expectedLosses: number }) {
  return graphQlRequest<ElearningControlRankSeriesMutation, ElearningControlRankSeriesMutationVariables & Record<string, unknown>>({
    operationName: "ElearningControlRankSeries", portal, query: ClassLeaderboardDocument, variables: { input },
  });
}
