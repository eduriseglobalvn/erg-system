import { describe, expect, it } from "vitest";

import type { SeaRival } from "@/features/games/sea/engine/sea-view";
import { championsOf } from "@/features/games/sea/student/sea-level";

describe("who won the level before", () => {
  const rivals = [{ id: "b", name: "Bình" }, { id: "c", name: "Chi" }] as SeaRival[];
  it("calls the player by \"Bạn\", first of all", () => {
    expect(championsOf({ champions: [], rivals })).toBe("");
    expect(championsOf({ champions: ["c"], rivals })).toBe("Chi");
    expect(championsOf({ champions: ["b", "me"], rivals })).toBe("Bạn, Bình");
  });
});
