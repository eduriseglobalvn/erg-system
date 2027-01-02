import { expect, it } from "vitest";

import type { ModerationPost } from "@/features/elearning/discussion-moderation/api/discussion-moderation-api";
import { filterThreads, lastTeacherAnswer, threadState, topAskers } from "./discussion-overview";

const item = (extra: object = {}) => ({ authorIsTeacher: false, content: "", createdAt: null, deleted: false, hasMoreReplies: false, hidden: false, replies: [], ...extra });
const post = (extra: object = {}) => ({ authorIsTeacher: false, authorName: "An", comments: [], hasMoreComments: false, hidden: false, ...extra }) as unknown as ModerationPost;

it("counts a question as answered only when a teacher answer is still visible", () => {
  expect(threadState(post())).toBe("open");
  expect(threadState(post({ comments: [item()] }))).toBe("open");
  expect(threadState(post({ comments: [item({ replies: [item({ authorIsTeacher: true })] })] }))).toBe("answered");
  expect(threadState(post({ comments: [item({ authorIsTeacher: true, deleted: true })] }))).toBe("open");
  expect(threadState(post({ comments: [item()], hasMoreComments: true }))).toBe("unknown");
  expect(threadState(post({ authorIsTeacher: true }))).toBeNull();
});

it("shows the newest teacher answer, filters, and ranks who asks most", () => {
  const answered = post({ authorName: "Bình", comments: [item({ authorIsTeacher: true, content: "mới", createdAt: "2027-01-02" }), item({ authorIsTeacher: true, content: "cũ", createdAt: "2027-01-01" })] });
  const posts = [post(), answered, post({ authorName: "Bình", hidden: true })];
  expect(lastTeacherAnswer(answered)?.content).toBe("mới");
  expect(filterThreads(posts, "answered")).toEqual([answered]);
  expect(filterThreads(posts, "hidden")).toHaveLength(1);
  expect(topAskers(posts)).toEqual([{ count: 2, name: "Bình" }, { count: 1, name: "An" }]);
});
