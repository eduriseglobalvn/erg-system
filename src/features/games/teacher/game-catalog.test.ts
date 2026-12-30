import { describe, expect, it } from "vitest";

import { GAME_TYPES, GAMES } from "@/features/games/teacher/game-catalog";

describe("game catalog", () => {
  it("lists Vượt vách as a game a teacher can pick", () => {
    expect(GAMES.SWING.name).toBe("Vượt vách");
    expect(GAME_TYPES).toContain("SWING");
  });

  it("lists Dò Mìn Ngược with its one rule", () => {
    expect(GAME_TYPES).toContain("DIG");
    expect(GAMES.DIG.name).toBe("Dò Mìn Ngược");
    expect(GAMES.DIG.blurb).toContain("mọi con số đều là 1");
  });

  it("never says đu about Vượt vách", () => {
    expect(JSON.stringify(GAMES.SWING)).not.toMatch(/(^|[^\p{L}])đu([^\p{L}]|$)/iu);
  });
});
