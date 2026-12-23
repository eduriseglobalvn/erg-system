import { describe, expect, it } from "vitest";

import { RULES, type TownState } from "@/features/games/town/engine/town-rules";
import { firstTown } from "@/features/games/town/student/town-save";

const open = (kind: string) => ({ no: 2, kind, total: 3, marks: [], open: true });

describe("firstTown", () => {
  it("starts a new player at the gate with the starting money", () => {
    expect(firstTown(null, { value: 0 }, null)).toEqual({ pos: 0, cash: RULES.startCash, plots: {}, queue: [], laps: 0 });
  });

  it("goes on with what the browser saved", () => {
    const saved: TownState = { pos: 7, cash: 240, plots: { 3: 99 }, queue: [{ kind: "offer", tile: 7 }], laps: 2 };
    expect(firstTown(JSON.stringify(saved), { value: 360 }, null)).toEqual(saved);
  });

  it("on another computer turns the money the server knows into cash", () => {
    expect(firstTown("not json", { value: 830 }, null)).toMatchObject({ pos: 0, cash: 830, plots: {} });
    expect(firstTown(JSON.stringify({ pos: 99, cash: 1, plots: {}, queue: [] }), { value: 830 }, null).cash).toBe(830);
  });

  it("asks the round the server still has open before anything else", () => {
    expect(firstTown(null, { value: 500 }, open("QUIZ")).queue).toEqual([{ kind: "round", round: "QUIZ" }]);
    const waiting = JSON.stringify({ pos: 3, cash: 500, plots: {}, queue: [{ kind: "round", round: "BUY", tile: 3 }], laps: 0 });
    expect(firstTown(waiting, { value: 500 }, open("BUY")).queue).toEqual([{ kind: "round", round: "BUY", tile: 3 }]);
    expect(firstTown(waiting, { value: 500 }, { ...open("BUY"), open: false }).queue).toHaveLength(1);
  });

  it("drops what a saved game cannot hold", () => {
    const odd = JSON.stringify({ pos: 3, cash: 500, plots: { 5: 1, 77: 1 }, queue: [{ kind: "round", round: "HACK" }, { kind: "offer", tile: 5 }], laps: 1 });
    expect(firstTown(odd, { value: 0 }, null)).toMatchObject({ plots: { 5: 1 }, queue: [{ kind: "offer", tile: 5 }] });
  });
});
