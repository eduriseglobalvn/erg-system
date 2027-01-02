import { expect, test } from "vitest";

import { mapClassWorkspaceToStudents, type LmsClassWorkspace } from "@/features/lms/api/lms-classroom-api";

test("the «Bài đang làm» column shows each student's own newest assignment (BUG-C-013)", () => {
  const page = { page: 0, size: 20, totalItems: 2, totalPages: 1, hasNext: false };
  const workspace = {
    classInfo: { id: "c1", name: "7A1" },
    students: { ...page, items: [{ id: "s1", fullName: "A", currentAssignmentTitle: "Ôn tập chủ đề 1" }, { id: "s2", fullName: "B", currentAssignmentTitle: null }] },
    assignments: { ...page, items: [{ id: "a", title: "Bài của lớp" }] },
  } as unknown as LmsClassWorkspace;
  expect(mapClassWorkspaceToStudents(workspace).map((s) => s.currentAssignment)).toEqual(["Ôn tập chủ đề 1", "Chưa làm bài nào"]);
});

describe("the account hint", () => {
  // The backend stores what a status change sends in upper case.
  it.each(["INACTIVE", "inactive"])("is given for a student whose status is %s", (status) => {
    const [student] = mapClassWorkspaceToStudents({ classInfo: { id: "c1", name: "6A1" }, students: { items: [{ id: "stu-1", fullName: "Học Sinh Mẫu", status }] } });
    expect(student.mentorNote).toBe("Cần kiểm tra trạng thái tài khoản học sinh.");
  });
});
