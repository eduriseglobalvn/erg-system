import { foldSearchText } from "@/domain/formatters/search-text";
import type { StudentDiscussionComment, StudentDiscussionFeedPost } from "@/features/elearning/student-dashboard/types/discussion-feed-types";
import { discussionReactionKeys, getPostCommentCount } from "@/features/elearning/student-dashboard/utils/discussion-feed-state";

export type DiscussionListFilter = "latest" | "teacher" | "unanswered" | "mine";

export function getPostTitle(post: StudentDiscussionFeedPost) {
  return post.title?.trim() || post.content.split(/\r?\n/u)[0].slice(0, 120);
}

export function isUnanswered(post: StudentDiscussionFeedPost) {
  return getPostCommentCount(post) === 0;
}

export function getDiscussionSubjects(posts: StudentDiscussionFeedPost[]) {
  return [...new Set(posts.map((post) => post.subject).filter((subject): subject is string => Boolean(subject)))];
}

/** Pinned threads first, then the newest post first; `subject` null means every subject. */
export function selectDiscussionThreads(posts: StudentDiscussionFeedPost[], filter: DiscussionListFilter, subject: string | null, query = "") {
  const needle = foldSearchText(query);
  return posts
    .filter((post) => (needle ? foldSearchText(`${getPostTitle(post)} ${post.content}`).includes(needle) : true))
    .filter((post) => (subject ? post.subject === subject : true))
    .filter((post) => (filter === "unanswered" ? isUnanswered(post) : filter === "mine" ? Boolean(post.mine) : filter === "teacher" ? Boolean(post.authorIsTeacher) : true))
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.createdAtMs - a.createdAtMs);
}

/** The teacher-chosen reply goes first; the rest keep their order. */
export function orderThreadReplies(post: StudentDiscussionFeedPost): StudentDiscussionComment[] {
  const accepted = post.comments.find((comment) => comment.id === post.acceptedReplyId);
  return accepted ? [accepted, ...post.comments.filter((comment) => comment !== accepted)] : post.comments;
}

export function getReactionTotal(reactions: StudentDiscussionFeedPost["reactions"]) {
  return discussionReactionKeys.reduce((total, key) => total + reactions[key].count, 0);
}
