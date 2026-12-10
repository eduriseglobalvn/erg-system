import type {
  ElearningSelfPracticeTopicsQuery,
  ElearningSetSelfPracticeTopicsVisibleMutation,
  ElearningSetSelfPracticeTopicsVisibleMutationVariables,
} from "@/lib/api/generated/graphql";
import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import SelfPracticeTopicsDocument from "./self-practice-topics.graphql?raw";

export type SelfPracticeTopic = ElearningSelfPracticeTopicsQuery["elearning"]["selfPracticeTopics"][number];

export const selfPracticeTopicKeys = { all: ["self-practice-topics"] as const };

/** Every curriculum topic with its Tự ôn bank questions and parts, and whether students see it (BUG-050, curriculum.manage). */
export async function loadSelfPracticeTopics(signal?: AbortSignal): Promise<SelfPracticeTopic[]> {
  const tenantId = getDefaultTenantId();
  const response = await graphQlRequest<ElearningSelfPracticeTopicsQuery, { tenantId: string | undefined }>({
    operationName: "ElearningSelfPracticeTopics",
    portal: "lcms",
    query: SelfPracticeTopicsDocument,
    signal,
    tenantId,
    variables: { tenantId },
  });
  return [...validateResponse(response, (value): value is ElearningSelfPracticeTopicsQuery =>
    isObject(value) && isObject(value.elearning) && Array.isArray(value.elearning.selfPracticeTopics),
  "elearning.self-practice-topics").elearning.selfPracticeTopics];
}

/** Shows or hides topics in students' Tự ôn; the backend refuses to start a hidden topic. Returns how many changed. */
export async function setSelfPracticeTopicsVisible(topicIds: readonly string[], visible: boolean) {
  const tenantId = getDefaultTenantId();
  const response = await graphQlRequest<ElearningSetSelfPracticeTopicsVisibleMutation, ElearningSetSelfPracticeTopicsVisibleMutationVariables & Record<string, unknown>>({
    operationName: "ElearningSetSelfPracticeTopicsVisible",
    portal: "lcms",
    query: SelfPracticeTopicsDocument,
    tenantId,
    variables: { tenantId, topicIds: [...topicIds], visible },
  });
  return response.setSelfPracticeTopicsVisible;
}
