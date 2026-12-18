import type {
  ElearningAnswerQuestionThreadMutation,
  ElearningAnswerQuestionThreadMutationVariables,
  ElearningTeacherQuestionThreadQuery,
  ElearningTeacherQuestionThreadQueryVariables,
  ElearningTeacherQuestionThreadsQuery,
} from "@/lib/api/generated/graphql";
import { graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import TeacherQuestionThreadsDocument from "./teacher-question-threads.graphql?raw";

export const teacherQuestionKeys = {
  all: ["teacher-question-threads"] as const,
  detail: (id: string) => ["teacher-question-threads", id] as const,
};

const request = { portal: "lms" as const, query: TeacherQuestionThreadsDocument };

export async function loadTeacherQuestionThreads(signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningTeacherQuestionThreadsQuery>({ ...request, operationName: "ElearningTeacherQuestionThreads", signal });
  return validateResponse(response, (value): value is ElearningTeacherQuestionThreadsQuery =>
    isObject(value) && isObject(value.elearning) && Array.isArray(value.elearning.teacherQuestionThreads),
  "elearning.teacher-question-threads").elearning.teacherQuestionThreads;
}

export async function loadTeacherQuestionThread(id: string, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningTeacherQuestionThreadQuery, ElearningTeacherQuestionThreadQueryVariables & Record<string, unknown>>({
    ...request, operationName: "ElearningTeacherQuestionThread", signal, variables: { id },
  });
  return validateResponse(response, (value): value is ElearningTeacherQuestionThreadQuery =>
    isObject(value) && isObject(value.elearning) && isObject(value.elearning.teacherQuestionThread),
  "elearning.teacher-question-thread").elearning.teacherQuestionThread;
}

export function answerQuestionThread(threadId: string, message: string) {
  return graphQlRequest<ElearningAnswerQuestionThreadMutation, ElearningAnswerQuestionThreadMutationVariables & Record<string, unknown>>({
    ...request, operationName: "ElearningAnswerQuestionThread", variables: { input: { message, threadId } },
  });
}
