import { describe, expect, it } from "vitest";

import { labelUrl, parseLabelToken } from "@/features/ams/labels/label-token";

const T = "abcdefghij0123456789_-";

describe("parseLabelToken", () => {
  it.each([
    ["printed url", `https://ams.erg.edu.vn/t/${T}`, T],
    ["trailing slash", `https://ams.erg.edu.vn/t/${T}/`, T],
    ["query and hash", `https://ams.erg.edu.vn/t/${T}?x=1#h`, T],
    ["http", `http://ams.erg.edu.vn/t/${T}`, T],
    ["localhost with port", `http://localhost:3001/t/${T}`, T],
    ["staging host", `https://ams-stg.erg.edu.vn/t/${T}`, T],
    ["bare token", T, T],
    ["surrounding whitespace is trimmed", `  ${T} \n`, T],
  ])("accepts %s", (_name, raw, expected) => {
    expect(parseLabelToken(raw)).toBe(expected);
  });

  it.each([
    ["empty", ""],
    ["foreign host", `https://evil.com/t/${T}`],
    ["lookalike host", `https://ams.erg.edu.vn.evil.com/t/${T}`],
    ["userinfo trick", `https://ams.erg.edu.vn@evil.com/t/${T}`],
    ["extra path segment", `https://ams.erg.edu.vn/t/${T}/b`],
    ["wrong prefix", `https://ams.erg.edu.vn/x/${T}`],
    ["malformed escape", "https://ams.erg.edu.vn/t/%E0%A4%A"],
    ["no scheme", `ams.erg.edu.vn/t/${T}`],
    ["script scheme", "javascript:x"],
    ["token too short", T.slice(1)],
    ["token too long", `${T}A`],
    ["serial barcode", "SN123"],
    ["serial with symbols", "a b/c"],
    ["url token wrong length", "https://ams.erg.edu.vn/t/abc123"],
  ])("rejects %s", (_name, raw) => {
    expect(parseLabelToken(raw)).toBeNull();
  });
});

describe("labelUrl", () => {
  it("builds the printed url", () => {
    expect(labelUrl(T)).toBe(`https://ams.erg.edu.vn/t/${T}`);
  });
});
