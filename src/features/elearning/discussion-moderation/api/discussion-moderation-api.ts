import type {
  ElearningCreateStudentDiscussionAsTeacherMutation,
  ElearningCreateStudentDiscussionAsTeacherMutationVariables,
  ElearningDeleteStudentDiscussionItemMutation,
  ElearningDeleteStudentDiscussionItemMutationVariables,
  ElearningDiscussionModerationClassesQuery,
  ElearningDiscussionModerationCommentsQuery,
  ElearningDiscussionModerationCommentsQueryVariables,
  ElearningDiscussionModerationFeedQuery,
  ElearningDiscussionModerationFeedQueryVariables,
  ElearningReplyStudentDiscussionAsTeacherMutation,
  ElearningReplyStudentDiscussionAsTeacherMutationVariables,
  ElearningSetStudentDiscussionHiddenMutation,
  ElearningSetStudentDiscussionHiddenMutationVariables,
  ElearningSetStudentDiscussionReactionAsTeacherMutation,
  ElearningSetStudentDiscussionReactionAsTeacherMutationVariables,
} from "@/lib/api/generated/graphql";
import { graphQlRequest, type GraphQlPortal } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import DiscussionModerationDocument from "./discussion-moderation.graphql?raw";

const MODERATION_COMMENTS_PAGE_SIZE = 20;

export type ModerationTargetType = "POST" | "COMMENT";
export type ModerationFeed = ElearningDiscussionModerationFeedQuery["elearning"]["discussionModerationFeed"];
export type ModerationPost = ModerationFeed["items"][number];
export type ModerationComment = ModerationPost["comments"][number];
export type ModerationReply = ModerationComment["replies"][number];

/** Teacher pages talk to the backend as "lms", Admin pages as "lcms"; the backend scopes classes by role. */
export const discussionModerationKeys = {
  classes: (portal: GraphQlPortal) => ["discussion-moderation", portal, "classes"] as const,
  feed: (portal: GraphQlPortal, classId: string) => ["discussion-moderation", portal, "feed", classId] as const,
};

export async function loadModerationClasses(portal: GraphQlPortal, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningDiscussionModerationClassesQuery>({
    operationName: "ElearningDiscussionModerationClasses",
    optionalFields: ["schoolName"],
    portal,
    query: DiscussionModerationDocument,
    signal,
  });
  return validateResponse(response, (value): value is ElearningDiscussionModerationClassesQuery =>
    isObject(value) && isObject(value.elearning) && Array.isArray(value.elearning.discussionModerationClasses),
  "elearning.discussion-moderation-classes").elearning.discussionModerationClasses;
}

export async function loadModerationFeed(portal: GraphQlPortal, classId: string, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningDiscussionModerationFeedQuery, ElearningDiscussionModerationFeedQueryVariables & Record<string, unknown>>({
    operationName: "ElearningDiscussionModerationFeed",
    portal,
    query: DiscussionModerationDocument,
    signal,
    variables: { input: { classId, page: 0, size: 50 } },
  });
  return validateResponse(response, (value): value is ElearningDiscussionModerationFeedQuery =>
    isObject(value) && isObject(value.elearning) && isObject(value.elearning.discussionModerationFeed)
      && Array.isArray(value.elearning.discussionModerationFeed.items),
  "elearning.discussion-moderation-feed").elearning.discussionModerationFeed;
}

/** Page 0 is the window the feed already embeds (newest 20), so "load more" starts at page 1. */
export async function loadModerationComments(portal: GraphQlPortal, postId: string, parentId: string | undefined, page: number, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningDiscussionModerationCommentsQuery, ElearningDiscussionModerationCommentsQueryVariables & Record<string, unknown>>({
    operationName: "ElearningDiscussionModerationComments",
    portal,
    query: DiscussionModerationDocument,
    signal,
    variables: { page, parentId, postId, size: MODERATION_COMMENTS_PAGE_SIZE },
  });
  return validateResponse(response, (value): value is ElearningDiscussionModerationCommentsQuery =>
    isObject(value) && isObject(value.elearning) && isObject(value.elearning.discussionModerationComments)
      && Array.isArray(value.elearning.discussionModerationComments.items)
      && typeof value.elearning.discussionModerationComments.hasNext === "boolean",
  "elearning.discussion-moderation-comments").elearning.discussionModerationComments;
}

export async function setDiscussionItemHidden(portal: GraphQlPortal, targetType: ModerationTargetType, targetId: string, hidden: boolean) {
  return graphQlRequest<ElearningSetStudentDiscussionHiddenMutation, ElearningSetStudentDiscussionHiddenMutationVariables & Record<string, unknown>>({
    operationName: "ElearningSetStudentDiscussionHidden",
    portal,
    query: DiscussionModerationDocument,
    variables: { input: { hidden, targetId, targetType } },
  });
}

/** A teacher/admin opens a question thread for the students of a class they look after. */
export async function createDiscussionAsTeacher(portal: GraphQlPortal, classId: string, title: string, content: string, mentionUserIds: string[] = []) {
  return graphQlRequest<ElearningCreateStudentDiscussionAsTeacherMutation, ElearningCreateStudentDiscussionAsTeacherMutationVariables & Record<string, unknown>>({
    operationName: "ElearningCreateStudentDiscussionAsTeacher",
    portal,
    query: DiscussionModerationDocument,
    variables: { input: { classId, content, idempotencyKey: crypto.randomUUID(), mentionUserIds, title } },
  });
}

/** A teacher/admin answers the post (no parent) or a comment; answering a reply lands under its root comment (two levels). */
export async function replyDiscussionAsTeacher(portal: GraphQlPortal, postId: string, parentCommentId: string | undefined, content: string, mentionUserIds: string[] = []) {
  return graphQlRequest<ElearningReplyStudentDiscussionAsTeacherMutation, ElearningReplyStudentDiscussionAsTeacherMutationVariables & Record<string, unknown>>({
    operationName: "ElearningReplyStudentDiscussionAsTeacher",
    portal,
    query: DiscussionModerationDocument,
    variables: { input: { content, idempotencyKey: crypto.randomUUID(), mentionUserIds, parentCommentId, postId } },
  });
}

export async function deleteDiscussionItem(portal: GraphQlPortal, targetType: ModerationTargetType, targetId: string) {
  return graphQlRequest<ElearningDeleteStudentDiscussionItemMutation, ElearningDeleteStudentDiscussionItemMutationVariables & Record<string, unknown>>({
    operationName: "ElearningDeleteStudentDiscussionItem",
    portal,
    query: DiscussionModerationDocument,
    variables: { input: { targetId, targetType } },
  });
}

/** The teacher/admin hearts (or un-hearts, sending the same "love" again) a post or comment of a class they moderate. */
export async function setDiscussionReactionAsTeacher(portal: GraphQlPortal, targetType: ModerationTargetType, targetId: string) {
  const data = await graphQlRequest<ElearningSetStudentDiscussionReactionAsTeacherMutation, ElearningSetStudentDiscussionReactionAsTeacherMutationVariables & Record<string, unknown>>({
    operationName: "ElearningSetStudentDiscussionReactionAsTeacher",
    portal,
    query: DiscussionModerationDocument,
    variables: { input: { reaction: "love", targetId, targetType } },
  });
  return data.setStudentDiscussionReactionAsTeacher;
}
