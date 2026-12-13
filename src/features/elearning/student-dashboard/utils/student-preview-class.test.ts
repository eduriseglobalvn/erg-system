import { describe, expect, it } from "vitest";

import {
  readPreviewClassId,
  studentPreviewHref,
  withPreviewClass,
} from "./student-preview-class";

describe("student preview class", () => {
  it("reads the requested class from the search", () => {
    expect(readPreviewClassId("?tab=ranking&previewClass=c2")).toBe("c2");
    expect(readPreviewClassId("?tab=ranking")).toBe("");
  });

  it("keeps other search params when switching class", () => {
    expect(withPreviewClass("?tab=ranking", "c1")).toBe("?tab=ranking&previewClass=c1");
    expect(withPreviewClass("?tab=ranking&previewClass=c1", "")).toBe("?tab=ranking");
    expect(withPreviewClass("?previewClass=c1", "")).toBe("");
  });

  it("builds the entry link", () => {
    expect(studentPreviewHref("c 1")).toBe("/student?previewClass=c+1");
  });
});
