import { nameInitials } from "@/domain/formatters/format-initials";
import type {
  CreateStudentDiscussionInput,
  ElearningCreateStudentDiscussionMutation,
  ElearningCreateStudentDiscussionMutationVariables,
  ElearningFollowStudentDiscussionMutation,
  ElearningFollowStudentDiscussionMutationVariables,
  ElearningMarkStudentAnnouncementReadMutation,
  ElearningMarkStudentAnnouncementReadMutationVariables,
  ElearningReplyStudentDiscussionMutation,
  ElearningReplyStudentDiscussionMutationVariables,
  ElearningSetStudentDiscussionReactionMutation,
  ElearningSetStudentDiscussionReactionMutationVariables,
  ElearningStudentDiscussionCommentsQuery,
  ElearningStudentDiscussionCommentsQueryVariables,
  ElearningStudentDiscussionFeedQuery,
  ElearningStudentDiscussionFeedQueryVariables,
  FollowStudentDiscussionInput,
  MarkStudentAnnouncementReadInput,
  ReplyStudentDiscussionInput,
  SetStudentDiscussionReactionInput,
} from "@/lib/api/generated/graphql";
import type {
  StudentDiscussionComment,
  StudentDiscussionFeedPost,
  StudentDiscussionReactionKey,
  StudentDiscussionReactionSummary,
} from "@/features/elearning/student-dashboard/types/discussion-feed-types";
import type { StudentDiscussionImageAttachment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { createReactionSummary, discussionReactionKeys } from "@/features/elearning/student-dashboard/utils/discussion-feed-state";
import { formatListTimeVi, formatTimeVi } from "@/domain/formatters/format-date";
import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import StudentEngagementDocument from "./student-engagement.graphql?raw";

export type StudentDiscussionFeedPage = {
  items: StudentDiscussionFeedPost[];
  page: number;
  size: number;
  totalItems: number;
  hasNext: boolean;
};

export async function loadStudentDiscussionFeed({
  tenantId = getDefaultTenantId(),
  accountId: _accountId,
  page = 0,
  size = 20,
  signal,
}: {
  tenantId?: string;
  accountId?: string | null;
  page?: number;
  size?: number;
  signal?: AbortSignal;
} = {}): Promise<StudentDiscussionFeedPage> {
  const response = await graphQlRequest<ElearningStudentDiscussionFeedQuery, ElearningStudentDiscussionFeedQueryVariables & Record<string, unknown>>({
    operationName: "ElearningStudentDiscussionFeed",
    portal: "elearning",
    query: StudentEngagementDocument,
    signal,
    tenantId,
    variables: { input: { page, size, tenantId } },
  });
  const valid = validateResponse(response, isDiscussionFeedResponse, "elearning.discussion-feed");
  const feed = valid.elearning.discussionFeed;
  return {
    hasNext: feed.hasNext,
    items: feed.items.map(mapPost),
    page: feed.page,
    size: feed.size,
    totalItems: feed.totalItems,
  };
}

/** Page 0 is the window the feed already embeds (newest 20), so "load more" starts at page 1. */
export async function loadStudentDiscussionComments({
  tenantId = getDefaultTenantId(),
  postId,
  parentId,
  page,
  size = 20,
  signal,
}: {
  tenantId?: string;
  postId: string;
  parentId?: string;
  page: number;
  size?: number;
  signal?: AbortSignal;
}): Promise<{ hasNext: boolean; items: StudentDiscussionComment[] }> {
  const response = await graphQlRequest<ElearningStudentDiscussionCommentsQuery, ElearningStudentDiscussionCommentsQueryVariables & Record<string, unknown>>({
    operationName: "ElearningStudentDiscussionComments",
    portal: "elearning",
    query: StudentEngagementDocument,
    signal,
    tenantId,
    variables: { page, parentId, postId, size, tenantId },
  });
  const valid = validateResponse(response, (value): value is ElearningStudentDiscussionCommentsQuery =>
    isObject(value) && isObject(value.elearning) && isObject(value.elearning.discussionComments)
      && Array.isArray(value.elearning.discussionComments.items) && typeof value.elearning.discussionComments.hasNext === "boolean",
  "elearning.discussion-comments");
  const comments = valid.elearning.discussionComments;
  return { hasNext: comments.hasNext, items: comments.items.map(mapComment) };
}

export async function createStudentDiscussion(input: CreateStudentDiscussionInput, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningCreateStudentDiscussionMutation, ElearningCreateStudentDiscussionMutationVariables & Record<string, unknown>>({
    operationName: "ElearningCreateStudentDiscussion",
    portal: "elearning",
    query: StudentEngagementDocument,
    signal,
    tenantId: input.tenantId ?? undefined,
    variables: { input },
  });
  validateResponse(response, hasObjectField("createStudentDiscussion", "id"), "elearning.discussion-create");
  return response.createStudentDiscussion;
}

export async function followStudentDiscussion(input: FollowStudentDiscussionInput, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningFollowStudentDiscussionMutation, ElearningFollowStudentDiscussionMutationVariables & Record<string, unknown>>({
    operationName: "ElearningFollowStudentDiscussion",
    portal: "elearning",
    query: StudentEngagementDocument,
    signal,
    tenantId: input.tenantId ?? undefined,
    variables: { input },
  });
  return response.followStudentDiscussion;
}

export async function replyStudentDiscussion(input: ReplyStudentDiscussionInput, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningReplyStudentDiscussionMutation, ElearningReplyStudentDiscussionMutationVariables & Record<string, unknown>>({
    operationName: "ElearningReplyStudentDiscussion",
    portal: "elearning",
    query: StudentEngagementDocument,
    signal,
    tenantId: input.tenantId ?? undefined,
    variables: { input },
  });
  validateResponse(response, hasObjectField("replyStudentDiscussion", "id"), "elearning.discussion-reply");
  return response.replyStudentDiscussion;
}

export async function setStudentDiscussionReaction(input: SetStudentDiscussionReactionInput, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningSetStudentDiscussionReactionMutation, ElearningSetStudentDiscussionReactionMutationVariables & Record<string, unknown>>({
    operationName: "ElearningSetStudentDiscussionReaction",
    portal: "elearning",
    query: StudentEngagementDocument,
    signal,
    tenantId: input.tenantId ?? undefined,
    variables: { input },
  });
  return validateResponse(response, hasObjectField("setStudentDiscussionReaction", "targetId"), "elearning.discussion-reaction").setStudentDiscussionReaction;
}

export async function markStudentAnnouncementRead(input: MarkStudentAnnouncementReadInput, signal?: AbortSignal) {
  const response = await graphQlRequest<ElearningMarkStudentAnnouncementReadMutation, ElearningMarkStudentAnnouncementReadMutationVariables & Record<string, unknown>>({
    operationName: "ElearningMarkStudentAnnouncementRead",
    portal: "elearning",
    query: StudentEngagementDocument,
    signal,
    tenantId: input.tenantId ?? undefined,
    variables: { input },
  });
  return validateResponse(response, hasObjectField("markStudentAnnouncementRead", "announcementId"), "elearning.announcement-read").markStudentAnnouncementRead;
}

function isDiscussionFeedResponse(value: unknown): value is ElearningStudentDiscussionFeedQuery {
  if (!isObject(value) || !isObject(value.elearning) || !isObject(value.elearning.discussionFeed)) return false;
  const feed = value.elearning.discussionFeed;
  return Array.isArray(feed.items) && feed.items.every((item) => isObject(item) && typeof item.id === "string") &&
    typeof feed.page === "number" && typeof feed.size === "number" && typeof feed.totalItems === "number" && typeof feed.hasNext === "boolean";
}

function hasObjectField<TKey extends string, TField extends string>(key: TKey, field: TField) {
  return (value: unknown): value is Record<TKey, Record<TField, string>> =>
    isObject(value) && isObject(value[key]) && typeof value[key][field] === "string";
}

function mapPost(post: ElearningStudentDiscussionFeedQuery["elearning"]["discussionFeed"]["items"][number]): StudentDiscussionFeedPost {
  const createdAtMs = toTimestamp(post.createdAt);
  return {
    acceptedReplyId: post.acceptedReplyId || undefined,
    attachments: mapAttachments(post.attachmentIds),
    authorId: post.authorId || undefined,
    authorInitials: post.authorInitials || initials(post.authorName),
    authorIsTeacher: post.authorIsTeacher,
    authorName: post.authorName || "Học viên",
    className: post.className || post.academicClassId || "",
    comments: post.comments.map(mapComment),
    content: post.content || post.title || "",
    createdAtLabel: formatRelativeDate(createdAtMs),
    createdAtMs,
    commentCount: post.commentCount,
    following: post.following,
    hasMoreComments: post.hasMoreComments,
    id: post.id,
    pinned: post.pinned,
    reactions: mapReactionSummary(post.reactions),
    relatedAssignmentTitle: post.assignmentId || undefined,
    subject: post.subject || undefined,
    title: post.title || undefined,
    viewerReaction: asReaction(post.viewerReaction),
  };
}

function mapComment(comment: ElearningStudentDiscussionFeedQuery["elearning"]["discussionFeed"]["items"][number]["comments"][number]): StudentDiscussionComment {
  const createdAtMs = toTimestamp(comment.createdAt);
  return {
    attachments: mapAttachments(comment.attachmentIds),
    authorInitials: comment.authorInitials || initials(comment.authorName),
    authorIsTeacher: comment.authorIsTeacher,
    authorName: comment.authorName || "Học viên",
    content: comment.content || "",
    createdAtLabel: formatRelativeDate(createdAtMs),
    createdAtMs,
    deleted: comment.deleted,
    hasMoreReplies: comment.hasMoreReplies,
    id: comment.id,
    reactions: mapReactionSummary(comment.reactions),
    replyCount: comment.replyCount,
    replies: comment.replies.map((reply) => ({
      attachments: mapAttachments(reply.attachmentIds),
      authorInitials: reply.authorInitials || initials(reply.authorName),
      authorIsTeacher: reply.authorIsTeacher,
      authorName: reply.authorName || "Học viên",
      content: reply.content || "",
      createdAtLabel: formatRelativeDate(toTimestamp(reply.createdAt)),
      createdAtMs: toTimestamp(reply.createdAt),
      deleted: reply.deleted,
      id: reply.id,
      reactions: mapReactionSummary(reply.reactions),
      replies: [],
      viewerReaction: asReaction(reply.viewerReaction),
    })),
    viewerReaction: asReaction(comment.viewerReaction),
  };
}

function mapReactionSummary(rows: ReadonlyArray<{ readonly reaction: string; readonly count: number }>): StudentDiscussionReactionSummary {
  const summary = createReactionSummary();
  rows.forEach((row) => {
    const key = asReaction(row.reaction);
    if (key) summary[key] = { ...summary[key], count: Math.max(0, row.count) };
  });
  return summary;
}

function asReaction(value: string | null | undefined): StudentDiscussionReactionKey | null {
  return discussionReactionKeys.includes(value as StudentDiscussionReactionKey) ? value as StudentDiscussionReactionKey : null;
}

function mapAttachments(ids: ReadonlyArray<string>): StudentDiscussionImageAttachment[] {
  return ids.map((id) => ({ id, name: id, type: "image", url: "" }));
}

function toTimestamp(value: string | null | undefined) {
  const timestamp = value ? new Date(value).getTime() : Date.now();
  return Number.isFinite(timestamp) ? timestamp : Date.now();
}

function formatRelativeDate(timestamp: number) {
  const minutes = Math.max(0, Math.round((Date.now() - timestamp) / 60000));
  if (minutes < 1) return "Vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  // Canvas wording: "07:40" today, "hôm qua 20:12", "08/11" within the year, else dd/MM/yyyy.
  const short = formatListTimeVi(timestamp);
  return short === "Hôm qua" ? `hôm qua ${formatTimeVi(timestamp)}` : short.replace(new RegExp(`/${new Date().getFullYear()}$`), "");
}

function initials(name: string | null | undefined) {
  return nameInitials(name) || "HV";
}
