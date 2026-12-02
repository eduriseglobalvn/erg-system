import { describe, expect, it } from "vitest";

import { normalizeQuizEditorGroups } from "./quiz-editor-normalizers";

describe("normalizeQuizEditorGroups", () => {
  it("keeps a blank question title blank instead of inventing one", () => {
    const [group] = normalizeQuizEditorGroups([{ id: "g1", slides: [{ id: "s1", title: "" }, { id: "s2" }] }]);
    expect(group.slides.map((slide) => slide.title)).toEqual(["", ""]);
  });

  it("treats every slide of the server draft as saved, even one sent while it was still marked unsaved (B2)", () => {
    const [group] = normalizeQuizEditorGroups([{ id: "g1", slides: [{ id: "s1", status: "unsaved" }, { id: "s2", status: "published" }, { id: "s3" }] }]);
    expect(group.slides.map((slide) => slide.status)).toEqual(["draft", "published", "draft"]);
  });
});
