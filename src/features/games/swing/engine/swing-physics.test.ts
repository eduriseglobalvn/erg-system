import { describe, expect, it } from "vitest";

import { BODY, hangAt, isHolding, STEP, stepClimber, type Climber, type SurfaceAt, type SwingInput } from "@/features/games/swing/engine/swing-physics";

const rock: SurfaceAt = () => "grip";
const moss: SurfaceAt = () => "slick";
const air: SurfaceAt = () => null;
const start = () => hangAt({ x: 500, h: 1000 });

function run(climber: Climber, seconds: number, input: Partial<SwingInput>, surface: SurfaceAt = rock): Climber {
  let current = climber;
  for (let i = 0; i < Math.round(seconds / STEP); i += 1) current = stepClimber(current, { left: true, right: true, jump: false, aim: { x: 500, h: 900 }, ...input }, surface);
  return current;
}

describe("stepClimber", () => {
  it("hangs still on two hands", () => {
    const rested = run(start(), 2, {});
    expect(isHolding(rested)).toBe(true);
    expect(Math.hypot(rested.vx, rested.vh)).toBeLessThan(5);
    expect(rested.left).toMatchObject({ x: 466, h: 1000 });
  });

  it("never stretches an arm, wherever the pointer goes", () => {
    let climber = start();
    for (let i = 0; i < 1200; i += 1) {
      climber = stepClimber(climber, { left: true, right: false, jump: false, aim: { x: 500 + 900 * Math.sin(i / 60), h: 1000 + 900 * Math.cos(i / 37) } }, rock);
      for (const [side, hand] of [[-1, climber.left], [1, climber.right]] as const) expect(Math.hypot(hand.x - climber.x - side * BODY.shoulder.x, hand.h - climber.h - BODY.shoulder.h)).toBeLessThan(BODY.arm * 1.15);
    }
  });

  it("pulls up far enough to reach one arm above the holding hand", () => {
    const up = run(start(), 1.5, { right: false, aim: { x: 480, h: 1400 } });
    expect(up.right.h).toBeGreaterThan(1000 + BODY.arm * 0.75);
    expect(up.h).toBeLessThan(1000);
  });

  it("a swing dies down when the pointer rests", () => {
    const pushed = { ...run(start(), 0.5, { right: false, aim: { x: 466, h: 700 } }), vx: 500 };
    const reachOf = (climber: Climber, seconds: number) => {
      let current = climber;
      let widest = 0;
      for (let i = 0; i < seconds / STEP; i += 1) {
        current = stepClimber(current, { left: true, right: false, jump: false, aim: { x: 466, h: 700 } }, rock);
        widest = Math.max(widest, Math.abs(current.x - 466));
      }
      return { current, widest };
    };
    const first = reachOf(pushed, 2);
    const later = reachOf(first.current, 2);
    expect(first.widest).toBeGreaterThan(50);
    expect(later.widest).toBeLessThan(first.widest);
  });

  it("swinging with the pointer reaches further than leaning", () => {
    const lean = run(start(), 3, { right: false, aim: { x: 900, h: 900 } });
    let climber = start();
    let widest = 0;
    for (let i = 0; i < 6 / STEP; i += 1) {
      climber = stepClimber(climber, { left: true, right: false, jump: false, aim: { x: climber.vx >= 0 ? 900 : 100, h: 880 } }, rock);
      widest = Math.max(widest, climber.x);
    }
    expect(widest).toBeGreaterThan(lean.x + 25);
  });

  it("falls when both hands let go, and a button held since before does not catch", () => {
    const falling = run(start(), 0.5, { left: false, right: false });
    expect(falling.h).toBeLessThan(start().h - 100);
    const late = run(run(falling, 0.4, { left: true, right: false }, air), 0.5, { left: true, right: false });
    expect(isHolding(late)).toBe(false);
    expect(isHolding(run(falling, 0.1, { left: true, right: false }))).toBe(true);
  });

  it("clicking left and right in turn climbs at a steady pace, but not when spammed", () => {
    const climbed = (cycle: number) => {
      let climber = start();
      for (let t = 0; t < 5; t += STEP) climber = stepClimber(climber, { left: t % cycle < cycle / 2, right: t % cycle >= cycle / 2, jump: false, aim: { x: 500, h: climber.h + 400 } }, rock);
      return climber.h - start().h;
    };
    expect(climbed(0.8)).toBeGreaterThan(800);
    for (const spam of [0.1, 0.15, 0.2, 0.3, 0.4]) expect(climbed(spam), `a click every ${spam / 2} s`).toBeLessThan(climbed(0.8) / 2);
  });

  it("slides down on wet moss", () => {
    const slid = run(start(), 1, {}, moss);
    expect(slid.left.h).toBeLessThan(1000 - 100);
  });

  it("jumps twice, not three times", () => {
    const jump = (climber: Climber) => stepClimber(climber, { left: false, right: false, jump: true, aim: { x: 500, h: 1200 } }, rock);
    const once = jump(start());
    expect(once.vh).toBeGreaterThan(400);
    const twice = jump(run(once, 0.3, { left: false, right: false }));
    expect(twice.vh).toBeGreaterThan(400);
    expect(jump(run(twice, 0.3, { left: false, right: false })).vh).toBeLessThan(400);
  });

  it("does not jump straight off a fall", () => {
    const falling = run(start(), 0.2, { left: false, right: false });
    expect(stepClimber(falling, { left: false, right: false, jump: true, aim: { x: 500, h: 1200 } }, rock).vh).toBeLessThan(0);
  });
});
