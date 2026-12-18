import { describe, expect, it } from "vitest";

import { weakSubline } from "@/features/games/hack/screens/result-screen";
import { formatNumber } from "@/features/games/hack/ui/hack-ui";

describe("hack display helpers", () => {
  it("groups thousands with a space, as in the designs", () => {
    expect(formatNumber(1540)).toBe("1 540");
    expect(formatNumber(6240)).toBe("6 240");
    expect(formatNumber(950)).toBe("950");
    expect(formatNumber(1234567)).toBe("1 234 567");
  });


  it("weak spot sub-line uses index + 1 and the wrong count", () => {
    expect(weakSubline({ index: 6, wrongCount: 2 })).toBe("nhiệm vụ 07 · sai 2 lần");
    expect(weakSubline({ index: 14, wrongCount: 0 })).toBe("nhiệm vụ 15");
  });
});
