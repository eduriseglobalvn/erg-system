import { beforeEach, describe, expect, it } from "vitest";

import { createCliff, PIXELS_PER_METER, type Point } from "@/features/games/swing/engine/swing-map";
import { hangAt, STEP, type SwingInput } from "@/features/games/swing/engine/swing-physics";
import { SwingRun } from "@/features/games/swing/engine/swing-run";

const idle: SwingInput = { left: false, right: false, jump: false, aim: { x: 0, h: 0 } };
const holding: SwingInput = { ...idle, left: true, right: true };

function play(run: SwingRun, seconds: number, input: SwingInput) {
  for (let i = 0; i < seconds / STEP; i += 1) run.step(input);
}
const fresh = () => new SwingRun(createCliff(1));
/** The rest closest to `meters` on the run's cliff. */
function restAt(run: SwingRun, meters: number): Point {
  const h = meters * PIXELS_PER_METER;
  return run.cliff.restsUpTo(h + 3000).reduce((best, rest) => (Math.abs(rest.h - h) < Math.abs(best.h - h) ? rest : best));
}
/** Hanging still at the rest closest to `meters`, climbing. */
function climbing(meters: number): SwingRun {
  const run = fresh();
  run.finishRound(0);
  play(run, 2, idle);
  const rest = restAt(run, meters);
  run.climber = hangAt(rest);
  play(run, 0.1, { ...holding, aim: { x: rest.x, h: 0 } });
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
    run = climbing(30);
  });

  it("opens with questions and starts higher the more are right", () => {
    const heights = [0, 1, 2, 3].map((right) => fresh().finishRound(right));
    expect(fresh().takeEvents()).toEqual([{ type: "round", kind: "START" }]);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
    expect(heights[3]).toBeGreaterThan(20);
  });

  it("waits until a button is held again", () => {
    const started = fresh();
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
      const last = climbing(30);
      last.hearts = 1;
      drop(last);
      expect(last.round).toBe("HEARTS");
      last.finishRound(right);
      expect(last.hearts).toBe(hearts);
    }
  });

  it("asks quick questions every 45 seconds of climbing", () => {
    const still = { ...holding, aim: { x: run.climber.x, h: 0 } };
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

  it("has no top: meters keep counting and the best never drops", () => {
    const high = climbing(150);
    expect(high.meters).toBeGreaterThan(100);
    expect(high.best).toBeGreaterThan(100);
    drop(high);
    expect(high.best).toBeGreaterThan(100);
  });

  it("a quick round won at 95 m lands on a rest higher up, even before the cliff is built there", () => {
    const quick = climbing(95);
    const before = quick.meters;
    play(quick, 46, { ...holding, aim: { x: quick.climber.x, h: 0 } });
    expect(quick.round).toBe("QUICK");
    expect(quick.finishRound(3)).toBeGreaterThan(before);
  });

  it("up in the sparse hard chunks, a quick round with any right answer lands higher, and more right never lands lower", () => {
    for (let m = 240; m <= 420; m += 7) {
      const landed = [1, 2, 3].map((right) => {
        const quick = climbing(m);
        quick.round = "QUICK";
        return { before: quick.meters, after: quick.finishRound(right) };
      });
      for (const { before, after } of landed) expect(after, `at ${m} m`).toBeGreaterThan(before);
      expect(landed[1].after, `at ${m} m`).toBeGreaterThanOrEqual(landed[0].after);
      expect(landed[2].after, `at ${m} m`).toBeGreaterThanOrEqual(landed[1].after);
    }
  });

  it("a hearts round lost with nothing right never lands above where the climber was", () => {
    for (let m = 20; m <= 420; m += 7) {
      const lost = climbing(m);
      lost.round = "HEARTS";
      const before = lost.meters;
      expect(lost.finishRound(0), `at ${m} m`).toBeLessThanOrEqual(before);
    }
  });

  it("a deep fall from just above a seam lands on a rest in the chunk below", () => {
    const seam = 20 * 4 - 150 / PIXELS_PER_METER;
    const high = climbing(seam + 3);
    const before = high.meters;
    drop(high);
    expect(high.finishRound(0)).toBeLessThan(before);
  });

  it("comes back at the height and hearts it had, without the opening questions", () => {
    const back = new SwingRun(createCliff(1), { meters: 120, hearts: 2 });
    expect(back.hearts).toBe(2);
    expect(back.meters).toBeGreaterThanOrEqual(110);
    expect(back.meters).toBeLessThanOrEqual(120);
    expect(back.best).toBeGreaterThanOrEqual(120);
    expect(back.phase).toBe("grab");
    expect(back.takeEvents()).toEqual([]);
  });

  it("comes back into the question that was open, with its hearts", () => {
    const back = new SwingRun(createCliff(1), { meters: 60, hearts: 0, round: "HEARTS" });
    expect(back.phase).toBe("question");
    expect(back.round).toBe("HEARTS");
    expect(back.hearts).toBe(0);
    expect(back.takeEvents()).toEqual([{ type: "round", kind: "HEARTS" }]);
  });

  it("comes back with at least one heart", () => {
    expect(new SwingRun(createCliff(1), { meters: 40, hearts: 0 }).hearts).toBe(1);
  });

  it("ends when the room says so", () => {
    run.end();
    const before = run.climber;
    play(run, 1, holding);
    expect(run.phase).toBe("done");
    expect(run.climber).toBe(before);
  });
});
