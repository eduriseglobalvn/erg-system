import { describe, expect, it } from "vitest";

import { weakSubline } from "@/features/games/hack/screens/result-screen";
import { PET_SPECIES } from "@/features/elearning/student-pet/pet-model";
import { formatNumber, petFor } from "@/features/games/hack/ui/hack-ui";

describe("hack display helpers", () => {
  it("groups thousands with a dot, the Vietnamese way", () => {
    expect(formatNumber(1540)).toBe("1.540");
    expect(formatNumber(6240)).toBe("6.240");
    expect(formatNumber(950)).toBe("950");
    expect(formatNumber(1234567)).toBe("1.234.567");
  });

  it("gives a player the same PET every time, and always one that exists", () => {
    const keys = PET_SPECIES.map((pet) => pet.key) as string[];
    expect(petFor("player-7")).toBe(petFor("player-7"));
    expect(["a", "player-7", "0f3c-22", ""].every((id) => keys.includes(petFor(id)))).toBe(true);
  });

  it("weak spot sub-line uses index + 1 and the wrong count", () => {
    expect(weakSubline({ index: 6, wrongCount: 2 })).toBe("câu 07 · sai 2 lần");
    expect(weakSubline({ index: 14, wrongCount: 0 })).toBe("câu 15");
  });
});
