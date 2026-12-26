import { describe, expect, it } from "vitest";
import { assignScheduleError, buildAssignmentRecipientInput, createAssignFormNonce, createAssignmentIdempotencyKey, futureStartHint } from "./assign-homework-recipient";

describe("futureStartHint", () => {
  const now = new Date(2026, 11, 8, 6, 30).getTime();
  it("warns only while the start is still ahead", () => {
    expect(futureStartHint("08/12/2026 08:00:00", now)).toContain("Học sinh chỉ làm được từ 08:00 08/12/2026");
    expect(futureStartHint("08/12/2026 06:30:00", now)).toBe("");
    expect(futureStartHint("08/12/2026 06:00:00", now)).toBe("");
  });
});

const base = {
  dueAt: "2026-11-16T16:59:00.000Z",
  formNonce: "form-1",
  quizIds: ["01a1bc36-485d-7ecf-b0d0-28dac866f6cf", "0b2c4d58-1111-7222-8333-944455556666"],
  recipient: { groupId: "group-gioi", recipientMode: "group" as const },
  startAt: "2026-11-09T01:00:00.000Z",
  title: "IC3 - Bài thử 20 câu (test giao diện làm bài) và thêm tiêu đề thật dài cho chắc",
};

describe("createAssignmentIdempotencyKey", () => {
  it("stays within the server's 128-char operationId limit however many quizzes are picked", () => {
    const many = { ...base, quizIds: Array.from({ length: 12 }, (_, i) => `${i}1a1bc36-485d-7ecf-b0d0-28dac866f6cf`) };
    expect(createAssignmentIdempotencyKey(base).length).toBeLessThanOrEqual(128);
    expect(createAssignmentIdempotencyKey(many).length).toBeLessThanOrEqual(128);
  });

  it("is stable for a retry and ignores quiz order, but changes when the assignment changes", () => {
    const key = createAssignmentIdempotencyKey(base);
    expect(createAssignmentIdempotencyKey({ ...base, quizIds: [...base.quizIds].reverse() })).toBe(key);
    expect(createAssignmentIdempotencyKey({ ...base, dueAt: "2026-11-17T16:59:00.000Z" })).not.toBe(key);
    expect(createAssignmentIdempotencyKey({ ...base, quizIds: [base.quizIds[0]] })).not.toBe(key);
    expect(createAssignmentIdempotencyKey({ ...base, supplementary: false })).toBe(key);
    expect(createAssignmentIdempotencyKey({ ...base, supplementary: true })).not.toBe(key);
  });

  it("re-assigning the same package to the same class from a new form is a new assignment, not a replay", () => {
    const key = createAssignmentIdempotencyKey(base);
    expect(createAssignmentIdempotencyKey({ ...base, formNonce: "form-2" })).not.toBe(key);
    expect(createAssignFormNonce()).not.toBe(createAssignFormNonce());
  });

  it("gives a second group or student set its own key instead of replaying the first assignment", () => {
    const key = createAssignmentIdempotencyKey(base);
    expect(createAssignmentIdempotencyKey({ ...base, recipient: { groupId: "group-yeu", recipientMode: "group" } })).not.toBe(key);

    const students = { ...base, recipient: { recipientMode: "students" as const, studentIds: ["s1", "s2"] } };
    const studentsKey = createAssignmentIdempotencyKey(students);
    expect(createAssignmentIdempotencyKey({ ...students, recipient: { ...students.recipient, studentIds: ["s2", "s1"] } })).toBe(studentsKey);
    expect(createAssignmentIdempotencyKey({ ...students, recipient: { ...students.recipient, studentIds: ["s3"] } })).not.toBe(studentsKey);
  });
});

describe("buildAssignmentRecipientInput", () => {
  const empty = {
    assignmentClassId: "c1",
    assignmentGroups: [],
    gradeStudentIdsByClass: {},
    selectedAssignmentGroupIds: new Set<string>(),
    selectedGradeClassIds: new Set<string>(),
    selectedGradeStudentIdsByClass: {},
    selectedGroupStudentIdsByGroup: {},
    targetType: "class" as const,
  };

  it("sends a whole-class pick as a class assignment and a partial pick as a student list (BUG-X-005)", () => {
    const classStudentIds = ["s1", "s2", "s3"];
    expect(buildAssignmentRecipientInput({ ...empty, classStudentIds, selectedStudentIds: new Set(classStudentIds) }))
      .toEqual({ classId: "c1", recipientMode: "class" });
    expect(buildAssignmentRecipientInput({ ...empty, classStudentIds, selectedStudentIds: new Set(["s1", "s2"]) }))
      .toEqual({ classId: "c1", recipientMode: "students", studentIds: ["s1", "s2"] });
  });
});

describe("assignScheduleError", () => {
  const now = new Date(2026, 11, 8, 6, 30).getTime();
  it("refuses a due time in the past and a start that is not before it", () => {
    expect(assignScheduleError("07/12/2026 08:00:00", "08/12/2026 06:00:00", now)).toContain("Hạn nộp đã qua");
    expect(assignScheduleError("10/12/2026 08:00:00", "09/12/2026 08:00:00", now)).toContain("trước hạn nộp");
    expect(assignScheduleError("08/12/2026 08:00:00", "09/12/2026 08:00:00", now)).toBe("");
  });
});
