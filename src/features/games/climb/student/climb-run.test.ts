import { describe, expect, it } from "vitest";

import { firstMap, firstRun, stageOf } from "@/features/games/climb/student/climb-run";
import type { GameSettings, PlayerState, RoundData } from "@/features/games/game-types";

const me = (value: number, stage = 0, lives = 2) => ({ value, stage, lives }) as PlayerState;
const round = (kind: string, open: boolean, marks: boolean[] = []): RoundData => ({ no: 1, kind, total: 3, marks, open });

describe("where the climb goes on", () => {
  it("starts from the cannon", () => {
    expect(firstRun(me(0), null)).toEqual({ stage: 0, setup: {} });
  });

  it("comes back to the same height, hearts and open questions after a reload", () => {
    expect(firstRun(me(140, 1), null)).toEqual({ stage: 1, setup: { resume: { meters: 40, hearts: 2 } } });
    expect(firstRun(me(31), round("FALL", true))).toEqual({ stage: 0, setup: { resume: { meters: 31, hearts: 2, round: "FALL" } } });
  });

  it("still gets the launch when the page closed right after the opening questions", () => {
    expect(firstRun(me(0), round("START", false, [true, false, true])).setup.resume?.opening).toBe(2);
  });

  it("is not launched a second time after falling back to the ground", () => {
    const fallen = { ...me(0), score: 12 };
    expect(firstRun(fallen, round("START", false, [true, false, false])).setup.resume).not.toHaveProperty("opening");
  });

  it("does not trust a map or a stage it does not know", () => {
    expect(firstMap({ options: { map: "moon" } } as unknown as GameSettings)).toBe("snow");
    expect(firstMap({ options: { map: "desert" } } as unknown as GameSettings)).toBe("desert");
    expect(stageOf({ stage: 2 })).toBe(2);
    for (const bad of [null, {}, { stage: -1 }, { stage: 1.5 }, { stage: "2" }]) expect(stageOf(bad)).toBeNull();
  });
});

describe("a round without one right answer", () => {
  it("is still to be done after a reload", () => {
    const missed = [false, false, false];
    expect(firstRun(me(0), round("START", false, missed)).setup.resume).toMatchObject({ round: "START", again: true });
    expect(firstRun(me(31), round("HEARTS", false, missed)).setup.resume).toMatchObject({ round: "HEARTS", again: true });
    expect(firstRun(me(31), round("PULL", false, [false])).setup.resume).not.toHaveProperty("round", "PULL");
  });
});
