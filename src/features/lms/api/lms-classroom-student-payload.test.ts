import { describe, expect, it } from "vitest";

import { buildCreateClassStudentPayload } from "@/features/lms/api/lms-class-student-api";

describe("buildCreateClassStudentPayload", () => {
  it("puts the student in the class and drops blank optional fields", () => {
    expect(
      buildCreateClassStudentPayload({ schoolId: "s1", classId: "c1", fullName: "  Nguyễn An ", studentCode: " ", birthday: "", parentPhone: " 0901 " }),
    ).toEqual({
      schoolId: "s1",
      academicClassId: "c1",
      fullName: "Nguyễn An",
      studentCode: undefined,
      birthday: undefined,
      parentPhone: "0901",
      status: "ACTIVE",
    });
  });
});
