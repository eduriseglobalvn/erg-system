import { describe, expect, it } from "vitest";

import { pairResult } from "./label-pair";

describe("pairResult", () => {
  it("matches an equal serial, ignoring case and spaces", () => {
    expect(pairResult("ERG-PC-0461", "9qw3t25 ", { serial: "9QW3T25" })).toBe("match");
  });
  it("fills when the book has no serial", () => {
    expect(pairResult("ERG-PC-0461", "9QW3T25", { serial: null })).toBe("filled");
  });
  it("flags a different serial", () => {
    expect(pairResult("ERG-PC-0459", "9QW3T25", { serial: "7ZZ0000" })).toBe("mismatch");
  });
});
