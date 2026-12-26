import { expect, it } from "vitest";

import { foldSearchText } from "./search-text";

it("ignores tone marks, case, đ and extra spaces", () => {
  expect(foldSearchText("  Nguyễn   Đức Ánh ")).toBe("nguyen duc anh");
  expect(foldSearchText("Kiểm tra 1").includes(foldSearchText("KIEM"))).toBe(true);
});
