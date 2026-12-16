import { describe, expect, it } from "vitest";

import { badGroups, concern, rankClimbers, rankGroups, splitGroups, type RoomClimber } from "@/features/games/climb/teacher/climb-room";

const climber = (name: string, best: number, more: Partial<RoomClimber> = {}): RoomClimber => ({ id: name, name, group: 1, height: best, best, hearts: 3, correct: 0, answered: 0, status: "climbing", wrong: [], ...more });

describe("climb room", () => {
  it("ranks by best height, then right answers, then name", () => {
    const ranked = rankClimbers([climber("Bình", 40), climber("An", 40), climber("Chi", 40, { correct: 2 }), climber("Dũng", 55)]);
    expect(ranked.map(({ name }) => name)).toEqual(["Dũng", "Chi", "An", "Bình"]);
  });

  it("scores a team by its average and a rope by its lowest member", () => {
    const climbers = [climber("An", 60), climber("Bình", 20), climber("Chi", 35, { group: 2 }), climber("Dũng", 35, { group: 2 })];
    expect(rankGroups("TEAM", climbers).map(({ no, score }) => [no, score])).toEqual([[1, 40], [2, 35]]);
    expect(rankGroups("ROPE", climbers).map(({ no, score }) => [no, score])).toEqual([[2, 35], [1, 20]]);
  });

  it("does not let a pair suffer for a member who lost the connection", () => {
    expect(rankGroups("ROPE", [climber("An", 60), climber("Bình", 5, { status: "offline" })])[0].score).toBe(60);
  });

  it.each([["ROPE", 2, 3], ["TEAM", 3, 5]] as const)("splits every class into %s groups of %i to %i", (mode, least, most) => {
    for (let count = least; count <= 45; count += 1) {
      const groups = splitGroups(count, mode);
      for (const no of new Set(groups)) {
        const size = groups.filter((group) => group === no).length;
        expect(size, `${count} players, group ${no}`).toBeGreaterThanOrEqual(least);
        expect(size, `${count} players, group ${no}`).toBeLessThanOrEqual(most);
      }
    }
  });

  it("mixes the groups differently every time", () => {
    const draw = (seed: number) => {
      let state = seed;
      return splitGroups(12, "ROPE", () => (state = (state * 16807) % 2147483647) / 2147483647).join();
    };
    expect(draw(1)).not.toBe(draw(2));
  });

  it("names the groups with a wrong size", () => {
    const climbers = [climber("An", 0), climber("Bình", 0, { group: 2 }), climber("Chi", 0, { group: 2 })];
    expect(badGroups("ROPE", climbers)).toEqual([1]);
    expect(badGroups("SOLO", climbers)).toEqual([]);
  });

  it("points at students who need help", () => {
    expect(concern(climber("An", 0, { status: "offline" }))).toBe("Mất kết nối");
    expect(concern(climber("An", 0, { answered: 8, correct: 2 }))).toBe("Mới đúng 2/8 câu");
    expect(concern(climber("An", 0, { answered: 3, correct: 0 }))).toBeNull();
  });
});
