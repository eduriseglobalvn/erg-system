import { describe, expect, it } from "vitest";

import { deviceKind } from "@/components/quiz/player-shell-runtime/device-kind";

describe("deviceKind", () => {
  it("names a phone, a tablet and a desktop without reading the user agent", () => {
    expect(deviceKind({ coarsePointer: true, shortSide: 375 })).toBe("phone");
    expect(deviceKind({ coarsePointer: true, shortSide: 768 })).toBe("tablet");
    expect(deviceKind({ coarsePointer: false, shortSide: 375 })).toBe("desktop");
  });
});
