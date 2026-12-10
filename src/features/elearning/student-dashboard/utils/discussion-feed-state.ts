import type { StudentDiscussionImageAttachment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import type {
  StudentDiscussionAuthor,
  StudentDiscussionComment,
  StudentDiscussionFeedPost,
  StudentDiscussionReactionKey,
  StudentDiscussionReactionSummary,
} from "@/features/elearning/student-dashboard/types/discussion-feed-types";
import { socialReactionKeys } from "@/types/social-reactions";

/** Shown, to students and teachers, in place of a comment a teacher deleted. */
export const DELETED_COMMENT_LABEL = "Giáo viên đã xoá bình luận do vi phạm";

export const discussionReactionKeys: StudentDiscussionReactionKey[] = socialReactionKeys;

export const viDiscussionReactions: Record<StudentDiscussionReactionKey, string> = {
  like: "Thích",
  love: "Yêu thích",
  care: "Cố lên",
  haha: "Haha",
  wow: "Wow",
  sad: "Buồn",
  angry: "Phẫn nộ",
};

export function createReactionSummary(
  labels: Record<StudentDiscussionReactionKey, string> = viDiscussionReactions,
  counts: Partial<Record<StudentDiscussionReactionKey, number>> = {},
): StudentDiscussionReactionSummary {
  return discussionReactionKeys.reduce<StudentDiscussionReactionSummary>((summary, key) => {
    summary[key] = {
      count: counts[key] ?? 0,
      label: labels[key],
    };
    return summary;
  }, {} as StudentDiscussionReactionSummary);
}

export function toggleFeedPostReaction(
  post: StudentDiscussionFeedPost,
  nextReaction: StudentDiscussionReactionKey,
): StudentDiscussionFeedPost {
  return {
    ...post,
    reactions: toggleReactionSummary(post.reactions, post.viewerReaction, nextReaction),
    viewerReaction: post.viewerReaction === nextReaction ? null : nextReaction,
  };
}

export function toggleFeedCommentReaction(
  post: StudentDiscussionFeedPost,
  commentId: string,
  nextReaction: StudentDiscussionReactionKey,
): StudentDiscussionFeedPost {
  return {
    ...post,
    comments: post.comments.map((comment) => toggleCommentReaction(comment, commentId, nextReaction)),
  };
}

export function addFeedComment({
  attachments,
  content,
  createdAtLabel = "Vừa xong",
  moderationWarning,
  parentCommentId,
  post,
  viewer,
}: {
  attachments: StudentDiscussionImageAttachment[];
  content: string;
  createdAtLabel?: string;
  moderationWarning?: boolean;
  parentCommentId?: string;
  post: StudentDiscussionFeedPost;
  viewer: StudentDiscussionAuthor;
}): StudentDiscussionFeedPost {
  const now = Date.now();
  const nextComment = createComment({
    attachments,
    content,
    createdAtLabel,
    createdAtMs: now,
    id: `comment-${post.id}-${now}`,
    moderationWarning,
    viewer,
  });

  if (!parentCommentId) {
    return {
      ...post,
      commentCount: post.commentCount === undefined ? undefined : post.commentCount + 1,
      comments: [...post.comments, nextComment],
    };
  }

  return {
    ...post,
    commentCount: post.commentCount === undefined ? undefined : post.commentCount + 1,
    // Two levels only: a reply to a reply joins the replies of its root comment.
    comments: post.comments.map((comment) =>
      comment.id === parentCommentId || comment.replies.some((reply) => reply.id === parentCommentId)
        ? { ...comment, replies: [...comment.replies, nextComment], replyCount: comment.replyCount === undefined ? undefined : comment.replyCount + 1 }
        : comment),
  };
}

export function getCommentCount(comments: StudentDiscussionComment[]): number {
  return comments.reduce((total, comment) => total + 1 + getCommentCount(comment.replies), 0);
}

/** Server total when present (the inline comments are only the first page), else the loaded tree. */
export function getPostCommentCount(post: StudentDiscussionFeedPost): number {
  return post.commentCount ?? getCommentCount(post.comments);
}

/** Pages run newest first and each page oldest to newest, so an older page goes in front; ids already loaded are dropped. */
export function mergeCommentPage<T extends { id: string }>(existing: readonly T[], incoming: readonly T[]): T[] {
  const known = new Set(existing.map((item) => item.id));
  return [...incoming.filter((item) => !known.has(item.id)), ...existing];
}

/** Folds a loaded page into the top-level comments (no parentId) or the replies of one root comment. */
export function applyCommentPage(
  post: StudentDiscussionFeedPost,
  parentId: string | undefined,
  page: { hasNext: boolean; items: StudentDiscussionComment[] },
): StudentDiscussionFeedPost {
  if (!parentId) return { ...post, comments: mergeCommentPage(post.comments, page.items), hasMoreComments: page.hasNext };
  return {
    ...post,
    comments: post.comments.map((comment) =>
      comment.id === parentId ? { ...comment, replies: mergeCommentPage(comment.replies, page.items), hasMoreReplies: page.hasNext } : comment),
  };
}

export function getFeedPostActivityMs(post: StudentDiscussionFeedPost): number {
  return Math.max(post.createdAtMs, getLatestCommentMs(post.comments));
}

function createComment({
  attachments,
  content,
  createdAtLabel,
  createdAtMs,
  id,
  moderationWarning,
  viewer,
}: {
  attachments: StudentDiscussionImageAttachment[];
  content: string;
  createdAtLabel: string;
  createdAtMs: number;
  id: string;
  moderationWarning?: boolean;
  viewer: StudentDiscussionAuthor;
}): StudentDiscussionComment {
  return {
    id,
    attachments,
    authorInitials: viewer.initials,
    authorName: viewer.name,
    content,
    createdAtLabel,
    createdAtMs,
    moderationWarning,
    reactions: createReactionSummary(),
    replies: [],
    viewerReaction: null,
  };
}

function toggleReactionSummary(
  reactions: StudentDiscussionReactionSummary,
  currentReaction: StudentDiscussionReactionKey | null,
  nextReaction: StudentDiscussionReactionKey,
): StudentDiscussionReactionSummary {
  const nextSummary = { ...reactions };

  if (currentReaction) {
    nextSummary[currentReaction] = {
      ...nextSummary[currentReaction],
      count: Math.max(0, nextSummary[currentReaction].count - 1),
    };
  }

  if (currentReaction !== nextReaction) {
    nextSummary[nextReaction] = {
      ...nextSummary[nextReaction],
      count: nextSummary[nextReaction].count + 1,
    };
  }

  return nextSummary;
}

function toggleCommentReaction(
  comment: StudentDiscussionComment,
  commentId: string,
  nextReaction: StudentDiscussionReactionKey,
): StudentDiscussionComment {
  if (comment.id === commentId) {
    return {
      ...comment,
      reactions: toggleReactionSummary(comment.reactions, comment.viewerReaction, nextReaction),
      viewerReaction: comment.viewerReaction === nextReaction ? null : nextReaction,
    };
  }

  return {
    ...comment,
    replies: comment.replies.map((reply) => toggleCommentReaction(reply, commentId, nextReaction)),
  };
}

function getLatestCommentMs(comments: StudentDiscussionComment[]): number {
  return comments.reduce(
    (latest, comment) => Math.max(latest, comment.createdAtMs, getLatestCommentMs(comment.replies)),
    0,
  );
}
