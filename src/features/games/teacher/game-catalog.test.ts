import { describe, expect, it } from "vitest";

import { GAME_TYPES, GAMES } from "@/features/games/teacher/game-catalog";

describe("game catalog", () => {
  it("lists Đu vách as a game a teacher can pick", () => {
    expect(GAMES.SWING.name).toBe("Đu vách");
    expect(GAME_TYPES).toContain("SWING");
  });
});
