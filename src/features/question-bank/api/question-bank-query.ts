import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  loadAllQuestionBankData,
  loadQuestionBankData,
  type QuestionBankApiData,
  updateQuizBankMeta,
  type QuizBankMetaInput,
  type QuestionBankWorkspaceInput,
} from "@/features/question-bank/api/question-bank-api";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { QUERY_POLICIES } from "@/lib/query-policy";

export const QUESTION_BANK_WORKSPACE_STALE_TIME_MS = QUERY_POLICIES.reference.staleTime;
export const QUESTION_BANK_WORKSPACE_GC_TIME_MS = QUERY_POLICIES.reference.gcTime;

export const questionBankQueryKeys = {
  root: (tenantId: string = getDefaultTenantId()) => ["question-bank", tenantId] as const,
  workspace: (
    tenantId: string = getDefaultTenantId(),
    filters: Omit<QuestionBankWorkspaceInput, "tenantId"> = {},
  ) => [...questionBankQueryKeys.root(tenantId), "workspace", normalizeQuestionBankWorkspaceFilters(filters)] as const,
  allQuestions: (tenantId: string = getDefaultTenantId()) =>
    [...questionBankQueryKeys.root(tenantId), "all-questions"] as const,
};

export function questionBankWorkspaceQueryOptions(
  tenantId: string = getDefaultTenantId(),
  filters: Omit<QuestionBankWorkspaceInput, "tenantId"> = {},
) {
  return {
    gcTime: QUESTION_BANK_WORKSPACE_GC_TIME_MS,
    placeholderData: (previousData: QuestionBankApiData | undefined) => previousData,
    queryFn: ({ signal }: { signal: AbortSignal }) => loadQuestionBankData(tenantId, filters, signal),
    queryKey: questionBankQueryKeys.workspace(tenantId, filters),
    refetchOnWindowFocus: false,
    staleTime: QUESTION_BANK_WORKSPACE_STALE_TIME_MS,
  };
}

export function useQuestionBankWorkspaceQuery(
  tenantId: string = getDefaultTenantId(),
  filters: Omit<QuestionBankWorkspaceInput, "tenantId"> = {},
) {
  return useQuery(questionBankWorkspaceQueryOptions(tenantId, filters));
}

/** The whole bank, all pages: for pickers that filter by level/topic on the client. */
export function allQuestionBankQuestionsQueryOptions(tenantId: string = getDefaultTenantId()) {
  return {
    gcTime: QUESTION_BANK_WORKSPACE_GC_TIME_MS,
    queryFn: ({ signal }: { signal: AbortSignal }) => loadAllQuestionBankData(tenantId, signal),
    queryKey: questionBankQueryKeys.allQuestions(tenantId),
    refetchOnWindowFocus: false,
    staleTime: QUESTION_BANK_WORKSPACE_STALE_TIME_MS,
  };
}

export function useAllQuestionBankQuestionsQuery(tenantId: string = getDefaultTenantId()) {
  return useQuery(allQuestionBankQuestionsQueryOptions(tenantId));
}

export function useUpdateQuizBankMetaMutation(tenantId: string = getDefaultTenantId()) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: QuizBankMetaInput) => updateQuizBankMeta(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: questionBankQueryKeys.root(tenantId) }),
  });
}

function normalizeQuestionBankWorkspaceFilters(filters: Omit<QuestionBankWorkspaceInput, "tenantId">) {
  return {
    includeQuestions: filters.includeQuestions ?? true,
    levelId: filters.levelId ?? "",
    page: Math.max(0, filters.page ?? 0),
    quizKind: filters.quizKind ?? "",
    search: filters.search?.trim() ?? "",
    size: Math.min(Math.max(filters.size ?? 50, 1), 50),
    status: filters.status ?? "",
    subjectId: filters.subjectId ?? "",
    topicId: filters.topicId ?? "",
  };
}
