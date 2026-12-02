import { describe, expect, it } from "vitest";

import { qrPath } from "@/features/ams/labels/ams-qr-code";

describe("qrPath", () => {
  it("encodes a 128-bit token as a real QR with finder squares and a quiet zone", () => {
    const { path, size } = qrPath("Zx3kP9qL2mN8vB4tR7wY1c");
    // 22 bytes at level M fits version 2 (25 modules) + 2-module border on each side.
    expect(size).toBe(29);
    // Top-left finder starts right after the quiet zone; module (0,0) of the border stays white.
    expect(path.startsWith("M2 2h1v1h-1z")).toBe(true);
    expect(path).not.toContain("M0 0h");
  });

  it("is deterministic and differs per token", () => {
    expect(qrPath("abc").path).toBe(qrPath("abc").path);
    expect(qrPath("abc").path).not.toBe(qrPath("abd").path);
  });
});
