import { describe, expect, it } from "vitest";

import { amsPath, assetStatusLabel, formatVnd } from "./ams-format";

describe("ams-format", () => {
  it("formats VND and null", () => {
    expect(formatVnd(12150000)).toBe("12.150.000đ");
    expect(formatVnd(null)).toBe("—");
  });

  it("builds idempotent /ams paths", () => {
    expect(amsPath("/assets")).toBe("/ams/assets");
    expect(amsPath("/ams/assets")).toBe("/ams/assets");
    expect(amsPath("")).toBe("/ams");
  });

  it("labels asset status", () => {
    expect(assetStatusLabel("in_repair")).toBe("Đang sửa chữa");
  });
});
