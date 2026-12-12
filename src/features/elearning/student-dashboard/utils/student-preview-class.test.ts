import { describe, expect, it } from "vitest";

import {
  previewSubmissionHref,
  readPreviewClassId,
  resolvePreviewClass,
  studentPreviewHref,
  withPreviewClass,
} from "./student-preview-class";

const classes = [{ id: "c1", name: "6A" }, { id: "c2", name: "7B" }];

describe("student preview class", () => {
  it("picks the requested class only when the teacher teaches it", () => {
    expect(resolvePreviewClass(classes, readPreviewClassId("?tab=ranking&previewClass=c2"))?.name).toBe("7B");
    expect(resolvePreviewClass(classes, "other")).toBeNull();
    expect(resolvePreviewClass(classes, "")).toBeNull();
    expect(resolvePreviewClass(undefined, "c1")).toBeNull();
  });

  it("keeps other search params when switching class", () => {
    expect(withPreviewClass("?tab=ranking", "c1")).toBe("?tab=ranking&previewClass=c1");
    expect(withPreviewClass("?tab=ranking&previewClass=c1", "")).toBe("?tab=ranking");
    expect(withPreviewClass("?previewClass=c1", "")).toBe("");
  });

  it("builds the entry and submission-review links", () => {
    expect(studentPreviewHref("c 1")).toBe("/student?previewClass=c+1");
    expect(previewSubmissionHref("c1", "a1")).toMatch(/\/homework\/progress\?classId=c1&assignmentId=a1$/);
  });
});
