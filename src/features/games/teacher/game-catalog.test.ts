import { describe, expect, it } from "vitest";

import { GAME_TYPES, GAMES } from "@/features/games/teacher/game-catalog";

describe("game catalog", () => {
  it("lists Vượt vách as a game a teacher can pick", () => {
    expect(GAMES.SWING.name).toBe("Vượt vách");
    expect(GAME_TYPES).toContain("SWING");
  });

  it("lists Vượt Bãi Mìn as a race with a mine detector", () => {
    expect(GAMES.DIG.name).toBe("Vượt Bãi Mìn");
    expect(GAMES.DIG.blurb).toContain("rương kho báu");
    expect(GAMES.DIG.blurb).toContain("máy dò");
  });

  it("never says đu about Vượt vách", () => {
    expect(JSON.stringify(GAMES.SWING)).not.toMatch(/(^|[^\p{L}])đu([^\p{L}]|$)/iu);
  });
});
