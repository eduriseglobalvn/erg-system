import { describe, expect, it } from "vitest";
import { assignmentKindOf, clampCopies, packageAssignmentKind, reassignNotice } from "./assignment-kind";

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
  it("says nothing for the first assign or before the server answered", () => {
    expect(reassignNotice({ earlierCount: 0, nextTitle: null }, "9A9")).toBeNull();
    expect(reassignNotice(undefined, "9A9")).toBeNull();
  });

  it("names the second assign (2) and leaves the first one as it is", () => {
    const notice = reassignNotice({ earlierCount: 1, nextTitle: "Unit 1: Family (2)", firstRenamedTo: null }, "9A9");
    expect(notice?.heading).toBe("Chủ đề này đã giao cho lớp 9A9 một lần");
    expect(notice?.nextTitle).toBe("Unit 1: Family (2)");
    expect(notice?.body).not.toContain("đổi tên");
    expect(notice?.body).toContain("học sinh đã làm bài trước vẫn phải làm bài 2");
  });

  it("uses the server's count and number for any number of earlier assignments", () => {
    const notice = reassignNotice({ earlierCount: 73, nextTitle: "Unit 1: Family (75)", firstRenamedTo: null }, "9A9");
    expect(notice?.heading).toBe("Chủ đề này đã giao cho lớp 9A9 73 lần");
    expect(notice?.body).not.toContain("đổi tên");
    expect(notice?.body).toContain("vẫn phải làm bài 75");
  });
});

describe("clampCopies", () => {
  it("keeps the copies a whole number from 1 to the server's 20", () => {
    expect(clampCopies("3")).toBe(3);
    expect(clampCopies("")).toBe(1);
    expect(clampCopies("0")).toBe(1);
    expect(clampCopies("2.6")).toBe(3);
    expect(clampCopies("99")).toBe(20);
  });
});
