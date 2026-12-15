import { describe, expect, it } from "vitest";

import { labelUrl, parseLabelToken } from "@/features/ams/labels/label-token";

describe("parseLabelToken", () => {
  it("reads the token from an ERG AMS url", () => {
    expect(parseLabelToken("https://ams.erg.edu.vn/t/abc123")).toBe("abc123");
  });
  it("accepts a bare token, trimmed", () => {
    expect(parseLabelToken("abc123")).toBe("abc123");
    expect(parseLabelToken("  abc123 \n")).toBe("abc123");
  });
  it("rejects foreign hosts and empty input", () => {
    expect(parseLabelToken("https://evil.com/t/abc")).toBeNull();
    expect(parseLabelToken("")).toBeNull();
  });
});

describe("labelUrl", () => {
  it("builds the printed url", () => {
    expect(labelUrl("abc")).toBe("https://ams.erg.edu.vn/t/abc");
  });
});
