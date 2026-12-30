import type {
  ElearningAcknowledgeRankMoveMutation,
  ElearningAcknowledgeRankMoveMutationVariables,
  ElearningAssignmentRankChangesQuery,
  ElearningAssignmentRankChangesQueryVariables,
  ElearningAssignmentXpPreviewQuery,
  ElearningAssignmentXpPreviewQueryVariables,
  ElearningGradeRankBoardQuery,
  ElearningGradeRankBoardQueryVariables,
  ElearningMasterRankBoardQuery,
  ElearningMasterRankBoardQueryVariables,
  ElearningMyFramesQuery,
  ElearningMyFramesQueryVariables,
  ElearningMyRankHistoryQuery,
  ElearningMyRankHistoryQueryVariables,
  ElearningMyRankQuery,
  ElearningMyRankQueryVariables,
  ElearningSelectFrameMutation,
  ElearningSelfPracticeCatalogQuery,
  ElearningSelfPracticeCatalogQueryVariables,
  ElearningSelfPracticePartQuestionIdsQuery,
  ElearningSelfPracticePartQuestionIdsQueryVariables,
  ElearningSelectFrameMutationVariables,
} from "@/lib/api/generated/graphql";
import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import TierDocument from "./student-tier.graphql?raw";
import { takeEarly } from "@/lib/query-head-start";
import { getCurrentElearningViewerSession } from "@/platform/auth/api/elearning-viewer-session";

export type MyRank = ElearningMyRankQuery["elearning"]["myRank"];
export type RankLpChange = MyRank["recentChanges"][number];
export type RankMove = NonNullable<MyRank["pendingMove"]>;
export type RankBoardEntry = ElearningGradeRankBoardQuery["elearning"]["gradeRankBoard"][number];
export type MyFrames = ElearningMyFramesQuery["elearning"]["myFrames"];
export type AssignmentXpPreview = ElearningAssignmentXpPreviewQuery["elearning"]["assignmentXpPreview"];

export type SelfPracticeCatalog = ElearningSelfPracticeCatalogQuery["elearning"]["selfPracticeCatalog"];
export type SelfPracticeQuiz = SelfPracticeCatalog["quizzes"][number];
export type SelfPracticePart = SelfPracticeQuiz["parts"][number];

export const studentTierKeys = {
  frames: (accountId: string) => ["student-tier", accountId, "frames"] as const,
};

export const studentRankKeys = {
  root: ["student-rank"] as const,
  mine: (accountId: string) => ["student-rank", accountId, "mine"] as const,
  history: (accountId: string) => ["student-rank", accountId, "history"] as const,
  board: (accountId: string) => ["student-rank", accountId, "board"] as const,
  master: (accountId: string) => ["student-rank", accountId, "master"] as const,
  xpPreview: (accountId: string, assignmentId: string) => ["student-rank", accountId, "xp-preview", assignmentId] as const,
  selfPractice: (accountId: string) => ["student-rank", accountId, "self-practice"] as const,
  selfPracticePart: (accountId: string, quizId: string, part: number) => ["student-rank", accountId, "self-practice", quizId, part] as const,
  assignmentChanges: (accountId: string, assignmentId: string) => ["student-rank", accountId, "assignment", assignmentId] as const,
};

const base = () => ({ portal: "elearning" as const, query: TierDocument, tenantId: getDefaultTenantId() });

export const MY_RANK_HEAD_START = "student-rank";

export async function loadMyRank(signal?: AbortSignal): Promise<MyRank> {
  const early = takeEarly<MyRank>(MY_RANK_HEAD_START, getCurrentElearningViewerSession()?.id);
  if (early) return early;
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningMyRankQuery, ElearningMyRankQueryVariables & Record<string, unknown>>({ ...rest, tenantId, operationName: "ElearningMyRank", signal, variables: { tenantId } });
  return validateResponse(response, (v): v is ElearningMyRankQuery => isObject(v) && isObject(v.elearning) && isObject(v.elearning.myRank), "elearning.my-rank").elearning.myRank;
}

/** Every XP row of the signed-in student, newest first ("recentChanges" of the rank holds only the latest 20). */
export async function loadMyRankHistory(signal?: AbortSignal): Promise<RankLpChange[]> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningMyRankHistoryQuery, ElearningMyRankHistoryQueryVariables & Record<string, unknown>>({ ...rest, tenantId, operationName: "ElearningMyRankHistory", signal, variables: { tenantId } });
  return [...validateResponse(response, (v): v is ElearningMyRankHistoryQuery => isObject(v) && isObject(v.elearning) && isObject(v.elearning.myRankHistory) && Array.isArray(v.elearning.myRankHistory.changes), "elearning.my-rank-history").elearning.myRankHistory.changes];
}

/** CLASS = the student's class, SCHOOL = their grade in their school, SYSTEM = their grade in every school. */
export type RankBoardScope = "CLASS" | "SCHOOL" | "SYSTEM";

export async function loadGradeRankBoard(limit: number, scope: RankBoardScope, signal?: AbortSignal): Promise<RankBoardEntry[]> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningGradeRankBoardQuery, ElearningGradeRankBoardQueryVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningGradeRankBoard", signal, variables: { tenantId, limit, scope },
  });
  return [...validateResponse(response, (v): v is ElearningGradeRankBoardQuery => isObject(v) && isObject(v.elearning) && Array.isArray(v.elearning.gradeRankBoard), "elearning.grade-rank-board").elearning.gradeRankBoard];
}

/** Cao thủ of the student's grade in every school, by XP. */
export async function loadMasterRankBoard(limit: number, signal?: AbortSignal): Promise<RankBoardEntry[]> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningMasterRankBoardQuery, ElearningMasterRankBoardQueryVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningMasterRankBoard", signal, variables: { tenantId, limit },
  });
  return [...validateResponse(response, (v): v is ElearningMasterRankBoardQuery => isObject(v) && isObject(v.elearning) && Array.isArray(v.elearning.masterRankBoard), "elearning.master-rank-board").elearning.masterRankBoard];
}

/** Most XP the first hand-in of the assignment can earn (rank rules); `counts: false` once it was handed in. */
export async function loadAssignmentXpPreview(assignmentId: string, signal?: AbortSignal): Promise<AssignmentXpPreview> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningAssignmentXpPreviewQuery, ElearningAssignmentXpPreviewQueryVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningAssignmentXpPreview", signal, variables: { tenantId, assignmentId },
  });
  return validateResponse(response, (v): v is ElearningAssignmentXpPreviewQuery => isObject(v) && isObject(v.elearning) && isObject(v.elearning.assignmentXpPreview), "elearning.assignment-xp-preview").elearning.assignmentXpPreview;
}

/** The student's rank ledger rows of one assignment this season, newest first (empty until the rank sweep writes them). */
export async function loadAssignmentRankChanges(assignmentId: string, signal?: AbortSignal): Promise<RankLpChange[]> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningAssignmentRankChangesQuery, ElearningAssignmentRankChangesQueryVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningAssignmentRankChanges", signal, variables: { tenantId, assignmentId },
  });
  return [...validateResponse(response, (v): v is ElearningAssignmentRankChangesQuery => isObject(v) && isObject(v.elearning) && Array.isArray(v.elearning.assignmentRankChanges), "elearning.assignment-rank-changes").elearning.assignmentRankChanges];
}

export async function loadMyFrames(signal?: AbortSignal): Promise<MyFrames> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningMyFramesQuery, ElearningMyFramesQueryVariables & Record<string, unknown>>({ ...rest, tenantId, operationName: "ElearningMyFrames", signal, variables: { tenantId } });
  return validateResponse(response, (v): v is ElearningMyFramesQuery => isObject(v) && isObject(v.elearning) && isObject(v.elearning.myFrames), "elearning.my-frames").elearning.myFrames;
}

/** `tierKey: null` = "Không dùng khung". The backend rejects a locked frame. */
export async function selectFrame(tierKey: string | null) {
  const { tenantId, ...rest } = base();
  return graphQlRequest<ElearningSelectFrameMutation, ElearningSelectFrameMutationVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningSelectFrame", variables: { tenantId, tierKey },
  });
}

export async function acknowledgeRankMove(id: string) {
  const { tenantId, ...rest } = base();
  return graphQlRequest<ElearningAcknowledgeRankMoveMutation, ElearningAcknowledgeRankMoveMutationVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningAcknowledgeRankMove", variables: { tenantId, id },
  });
}

/** Curriculum quizzes of the student's class the student may practise on their own, split into parts of at most 30 questions, with today's practice XP against the daily cap (BUG-016). */
export async function loadSelfPracticeCatalog(signal?: AbortSignal): Promise<SelfPracticeCatalog> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningSelfPracticeCatalogQuery, ElearningSelfPracticeCatalogQueryVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningSelfPracticeCatalog", signal, variables: { tenantId },
  });
  return validateResponse(response, (v): v is ElearningSelfPracticeCatalogQuery => isObject(v) && isObject(v.elearning) && isObject(v.elearning.selfPracticeCatalog), "elearning.self-practice-catalog").elearning.selfPracticeCatalog;
}

/** Runtime question ids of one part, in order; the player keeps only these questions (BUG-035). */
export async function loadSelfPracticePartQuestionIds(quizId: string, part: number, signal?: AbortSignal): Promise<string[]> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningSelfPracticePartQuestionIdsQuery, ElearningSelfPracticePartQuestionIdsQueryVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningSelfPracticePartQuestionIds", signal, variables: { tenantId, quizId, part },
  });
  return [...validateResponse(response, (v): v is ElearningSelfPracticePartQuestionIdsQuery => isObject(v) && isObject(v.elearning) && Array.isArray(v.elearning.selfPracticePartQuestionIds), "elearning.self-practice-part-question-ids").elearning.selfPracticePartQuestionIds];
}
