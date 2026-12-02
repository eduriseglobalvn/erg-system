import { describe, expect, it } from "vitest";
import { assignmentKindOf, packageAssignmentKind, reassignNotice } from "./assignment-kind";

describe("packageAssignmentKind", () => {
  it("defaults to Kiểm tra only when every picked package is a test", () => {
    expect(packageAssignmentKind(["test"])).toBe("testing");
    expect(packageAssignmentKind(["TESTING", "test"])).toBe("testing");
    expect(packageAssignmentKind(["test", "train"])).toBe("training");
    expect(packageAssignmentKind([])).toBe("training");
  });
});

describe("assignmentKindOf", () => {
  it("treats anything but testing as training, like the server", () => {
    expect(assignmentKindOf("testing")).toBe("testing");
    expect(assignmentKindOf(" TESTING ")).toBe("testing");
    expect(assignmentKindOf("training")).toBe("training");
    expect(assignmentKindOf(null)).toBe("training");
  });
});

describe("reassignNotice", () => {
  it("says nothing for the first assign", () => {
    expect(reassignNotice([], "Bài tập 9A9", "9A9")).toBeNull();
  });

  it("names the second assign 2 and the untouched first one 1", () => {
    const notice = reassignNotice(["Bài tập 9A9"], "Bài tập 9A9", "9A9");
    expect(notice?.heading).toBe("Gói này đã giao cho lớp 9A9 một lần");
    expect(notice?.nextTitle).toBe("Bài tập 9A9 2");
    expect(notice?.body).toContain("Bài đã giao trước đổi tên thành Bài tập 9A9 1.");
    expect(notice?.body).toContain("học sinh đã làm bài 1 vẫn phải làm bài 2");
  });

  it("keeps a renamed first assignment and numbers the third assign 3", () => {
    expect(reassignNotice(["Ôn tập"], "Bài tập 9A9", "9A9")?.body).not.toContain("đổi tên");
    expect(reassignNotice(["Bài tập 9A9 1", "Bài tập 9A9 2"], "Bài tập 9A9", "9A9")?.nextTitle).toBe("Bài tập 9A9 3");
  });

  it("never reuses a number left by an archived assignment, like the server", () => {
    expect(reassignNotice(["Bài tập 9A9 2"], "Bài tập 9A9", "9A9")?.nextTitle).toBe("Bài tập 9A9 3");
  });
});
