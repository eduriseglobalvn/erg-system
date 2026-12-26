import { describe, expect, it } from "vitest";

import { GAME_TYPES, GAMES } from "@/features/games/teacher/game-catalog";

describe("game catalog", () => {
  it("lists Vượt vách as a game a teacher can pick", () => {
    expect(GAMES.SWING.name).toBe("Vượt vách");
    expect(GAME_TYPES).toContain("SWING");
  });

  it("lists Đảo Ẩn Số, and never calls its crabs mines", () => {
    expect(GAME_TYPES).toContain("DIG");
    expect(JSON.stringify(GAMES.DIG)).not.toMatch(/mìn/iu);
  });

  it("never says đu about Vượt vách", () => {
    expect(JSON.stringify(GAMES.SWING)).not.toMatch(/(^|[^\p{L}])đu([^\p{L}]|$)/iu);
  });
});
