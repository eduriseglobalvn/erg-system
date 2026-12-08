import { expect, test } from "vitest";

import { mapWorkspace } from "@/features/question-bank/api/question-bank-mappers";

test("fallback labels are written in Vietnamese with diacritics", () => {
  const workspace = mapWorkspace({
    subjects: [{ id: "s1", label: "Toán" }],
    questions: { items: [{ id: "q1", subjectId: "s1" }, { id: "q2", subjectId: "s1", lastUsedAt: "not-a-date" }], page: 0, size: 50, totalItems: 2, totalPages: 1, hasNext: false, hasPrevious: false },
  });

  expect(workspace.subjects[0]?.companyScopeLabel).toBe("Dùng chung toàn công ty");
  expect(workspace.questions[0]).toMatchObject({ categoryLabel: "Chủ đề", stem: "Câu hỏi 1", lastUsedAt: "Mới cập nhật" });
  expect(workspace.questions[1]?.lastUsedAt).toBe("Mới cập nhật");
});

test("topics are numbered per level in course-structure order, and packages follow that order", () => {
  const workspace = mapWorkspace({
    subjects: [{ id: "ic3", label: "IC3 GS6" }],
    levels: [{ id: "l1", label: "Level 1", subjectId: "ic3" }, { id: "l2", label: "Level 2", subjectId: "ic3" }],
    topics: [
      { id: "t1", label: "Căn bản về công nghệ", levelId: "l1" },
      { id: "t2", label: "Cộng tác", levelId: "l1" },
      { id: "t3", label: "Chủ đề 1: Đã đánh số", levelId: "l2" },
    ],
    questions: { items: [{ id: "q1", subjectId: "ic3", levelId: "l1", topicId: "t2", categoryLabel: "Cộng tác" }], page: 0, size: 50, totalItems: 1, totalPages: 1, hasNext: false, hasPrevious: false },
    quizzes: [
      { id: "z-l2", title: "Bài L2", subjectId: "ic3", levelId: "l2", categoryId: "t3" },
      { id: "z-t2", title: "Cộng tác", subjectId: "ic3", levelId: "l1", categoryId: "t2" },
      { id: "z-t1", title: "Căn bản", subjectId: "ic3", categoryId: "t1" },
    ],
  });

  expect(workspace.subjects[0]?.categories.map((category) => category.label)).toEqual([
    "Chủ đề 1: Căn bản về công nghệ",
    "Chủ đề 2: Cộng tác",
    "Chủ đề 1: Đã đánh số",
  ]);
  expect(workspace.questions[0]?.categoryLabel).toBe("Chủ đề 2: Cộng tác");
  expect(workspace.quizzes.map((quiz) => quiz.id)).toEqual(["z-t1", "z-t2", "z-l2"]);
  // A package without a level takes its topic's level.
  expect(workspace.quizzes[0]?.levelId).toBe("l1");
});
