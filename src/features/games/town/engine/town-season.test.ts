import { describe, expect, it } from "vitest";

import { townSeason } from "@/features/games/town/engine/town-season";

describe("townSeason", () => {
  it("is Christmas on the days the LMS is decorated for it", () => {
    expect(townSeason(new Date(2026, 11, 24))).toBe("noel");
    expect(townSeason(new Date(2026, 11, 27))).toBe("garden");
  });

  it("is Tết from two weeks before the lunar new year to a week after", () => {
    expect(townSeason(new Date(2027, 0, 22))).toBe("garden");
    expect(townSeason(new Date(2027, 0, 23))).toBe("tet");
    expect(townSeason(new Date(2027, 1, 13, 23))).toBe("tet");
    expect(townSeason(new Date(2027, 1, 14))).toBe("garden");
  });

  it("is a garden the rest of the year, and the address can force a scene", () => {
    expect(townSeason(new Date(2027, 5, 1))).toBe("garden");
    expect(townSeason(new Date(2027, 5, 1), "tet")).toBe("tet");
    expect(townSeason(new Date(2026, 11, 24), "garden")).toBe("garden");
    expect(townSeason(new Date(2027, 5, 1), "anything")).toBe("garden");
  });
});
