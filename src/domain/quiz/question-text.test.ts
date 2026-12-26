import { expect, it } from "vitest";

import { questionText } from "./question-text";

it("drops the importer's table markers and leaves other text alone", () => {
  expect(questionText("Chọn đáp án đúng [/BẢNG]")).toBe("Chọn đáp án đúng");
  expect(questionText("[BẢNG] A | B [/BẢNG]\nCâu hỏi")).toBe("A | B\nCâu hỏi");
  expect(questionText("  giữ  nguyên [bảng số] ")).toBe("  giữ  nguyên [bảng số] ");
});
