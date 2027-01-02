import type { ModerationPost } from "@/features/elearning/discussion-moderation/api/discussion-moderation-api";

/** "unknown": a long thread whose older comments were not loaded, and no teacher among the loaded ones. */
export type ThreadState = "answered" | "open" | "unknown";

/** Every teacher answer among the loaded comments, oldest first; hidden and deleted ones do not count. */
function teacherAnswers(post: ModerationPost) {
  return post.comments
    .flatMap((comment) => [comment, ...comment.replies])
    .filter((item) => item.authorIsTeacher && !item.deleted && !item.hidden);
}

export const lastTeacherAnswer = (post: ModerationPost) => teacherAnswers(post).sort((a, b) => (a.createdAt ?? "").localeCompare(b.createdAt ?? "")).at(-1);

/** Whether a student's question has an answer from a teacher; null for a topic the teacher opened. */
export function threadState(post: ModerationPost): ThreadState | null {
  if (post.authorIsTeacher) return null;
  if (teacherAnswers(post).length) return "answered";
  return post.hasMoreComments || post.comments.some((comment) => comment.hasMoreReplies) ? "unknown" : "open";
}

export type ThreadFilter = "all" | "open" | "answered" | "hidden";

export function filterThreads(posts: readonly ModerationPost[], filter: ThreadFilter) {
  if (filter === "all") return posts;
  if (filter === "hidden") return posts.filter((post) => post.hidden);
  return posts.filter((post) => threadState(post) === filter);
}

/** Students by how many of the loaded questions are theirs, most first; names only, the feed has no student id. */
export function topAskers(posts: readonly ModerationPost[], limit = 5) {
  const counts = new Map<string, number>();
  for (const post of posts) if (!post.authorIsTeacher && post.authorName) counts.set(post.authorName, (counts.get(post.authorName) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ count, name })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "vi")).slice(0, limit);
}
