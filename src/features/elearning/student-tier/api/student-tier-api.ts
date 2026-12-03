import type {
  ElearningAcknowledgeRankMoveMutation,
  ElearningAcknowledgeRankMoveMutationVariables,
  ElearningGradeRankBoardQuery,
  ElearningGradeRankBoardQueryVariables,
  ElearningMyFramesQuery,
  ElearningMyFramesQueryVariables,
  ElearningMyRankQuery,
  ElearningMyRankQueryVariables,
  ElearningSelectFrameMutation,
  ElearningSelectFrameMutationVariables,
} from "@/lib/api/generated/graphql";
import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import TierDocument from "./student-tier.graphql?raw";

export type MyRank = ElearningMyRankQuery["elearning"]["myRank"];
export type RankLpChange = MyRank["recentChanges"][number];
export type RankMove = NonNullable<MyRank["pendingMove"]>;
export type RankBoardEntry = ElearningGradeRankBoardQuery["elearning"]["gradeRankBoard"][number];
export type MyFrames = ElearningMyFramesQuery["elearning"]["myFrames"];

export const studentTierKeys = {
  frames: (accountId: string) => ["student-tier", accountId, "frames"] as const,
};

export const studentRankKeys = {
  root: ["student-rank"] as const,
  mine: (accountId: string) => ["student-rank", accountId, "mine"] as const,
  board: (accountId: string) => ["student-rank", accountId, "board"] as const,
};

const base = () => ({ portal: "elearning" as const, query: TierDocument, tenantId: getDefaultTenantId() });

export async function loadMyRank(signal?: AbortSignal): Promise<MyRank> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningMyRankQuery, ElearningMyRankQueryVariables & Record<string, unknown>>({ ...rest, tenantId, operationName: "ElearningMyRank", signal, variables: { tenantId } });
  return validateResponse(response, (v): v is ElearningMyRankQuery => isObject(v) && isObject(v.elearning) && isObject(v.elearning.myRank), "elearning.my-rank").elearning.myRank;
}

export async function loadGradeRankBoard(limit: number, signal?: AbortSignal): Promise<RankBoardEntry[]> {
  const { tenantId, ...rest } = base();
  const response = await graphQlRequest<ElearningGradeRankBoardQuery, ElearningGradeRankBoardQueryVariables & Record<string, unknown>>({
    ...rest, tenantId, operationName: "ElearningGradeRankBoard", signal, variables: { tenantId, limit },
  });
  return [...validateResponse(response, (v): v is ElearningGradeRankBoardQuery => isObject(v) && isObject(v.elearning) && Array.isArray(v.elearning.gradeRankBoard), "elearning.grade-rank-board").elearning.gradeRankBoard];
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
