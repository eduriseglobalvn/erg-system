import { beforeEach, describe, expect, it } from "vitest";

import { RESTS } from "@/features/games/swing/engine/swing-map";
import { hangAt, STEP, type SwingInput } from "@/features/games/swing/engine/swing-physics";
import { SwingRun } from "@/features/games/swing/engine/swing-run";

const idle: SwingInput = { left: false, right: false, jump: false, aim: { x: 0, h: 0 } };
const holding: SwingInput = { ...idle, left: true, right: true };

function play(run: SwingRun, seconds: number, input: SwingInput) {
  for (let i = 0; i < seconds / STEP; i += 1) run.step(input);
}
/** Hanging still at a rest, climbing. */
function climbing(rest: number): SwingRun {
  const run = new SwingRun();
  run.finishRound(0);
  play(run, 2, idle);
  run.climber = hangAt(RESTS[rest]);
  play(run, 0.1, { ...holding, aim: { x: RESTS[rest].x, h: 0 } });
  run.takeEvents();
  return run;
}
/** Over the sea, where nothing catches. */
function drop(run: SwingRun) {
  run.climber = { ...run.climber, x: -400, left: { ...run.climber.left, holds: false }, right: { ...run.climber.right, holds: false } };
  play(run, 3, { ...idle, aim: { x: -400, h: 0 } });
}

describe("SwingRun", () => {
  let run: SwingRun;
  beforeEach(() => {
    run = climbing(8);
  });

  it("opens with questions and starts higher the more are right", () => {
    const heights = [0, 1, 2, 3].map((right) => new SwingRun().finishRound(right));
    expect(new SwingRun().takeEvents()).toEqual([{ type: "round", kind: "START" }]);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
    expect(heights[3]).toBeGreaterThan(20);
  });

  it("waits until a button is held again", () => {
    const started = new SwingRun();
    started.finishRound(2);
    play(started, 5, idle);
    expect(started.phase).toBe("grab");
    play(started, 0.1, holding);
    expect(started.phase).toBe("climb");
  });

  it("a deep fall costs a heart, and one right answer brings the climber back", () => {
    const before = run.meters;
    drop(run);
    expect(run.takeEvents()).toEqual([{ type: "heart" }, { type: "round", kind: "FALL" }]);
    expect(run.hearts).toBe(2);
    expect(run.finishRound(1)).toBeCloseTo(before, 0);
  });

  it("no right answer ends a deep fall further down", () => {
    const before = run.meters;
    drop(run);
    expect(run.finishRound(0)).toBeLessThan(before - 11);
  });

  it("the shield of three right answers takes one fall", () => {
    run.shield = true;
    drop(run);
    expect(run.hearts).toBe(3);
    expect(run.shield).toBe(false);
    run.finishRound(1);
    play(run, 2, idle);
    play(run, 0.1, holding);
    drop(run);
    expect(run.hearts).toBe(2);
  });

  it("gives back as many hearts as right answers, at least one", () => {
    for (const [right, hearts] of [[0, 1], [2, 2], [3, 3]] as const) {
      const last = climbing(8);
      last.hearts = 1;
      drop(last);
      expect(last.round).toBe("HEARTS");
      last.finishRound(right);
      expect(last.hearts).toBe(hearts);
    }
  });

  it("asks quick questions every 45 seconds of climbing", () => {
    const still = { ...holding, aim: { x: RESTS[8].x, h: 0 } };
    play(run, 41, still);
    expect(run.quickIn).not.toBeNull();
    play(run, 5, still);
    expect(run.round).toBe("QUICK");
    const before = run.meters;
    expect(run.finishRound(2)).toBeGreaterThan(before + 5);
  });

  it("hangs on when the player looks away", () => {
    run.hangOn();
    play(run, 5, idle);
    expect(run.phase).toBe("grab");
    play(run, 0.1, { ...holding, left: false });
    expect(run.phase).toBe("climb");
    expect(run.climber.right.holds).toBe(true);
  });

  it("a short fall into the sea costs nothing", () => {
    const low = climbing(0);
    drop(low);
    expect(low.hearts).toBe(3);
    expect(low.takeEvents()).toEqual([{ type: "splash" }]);
    expect(low.phase).toBe("grab");
  });
});
