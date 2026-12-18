import { describe, expect, it } from "vitest";

import { CLIMB_MAPS, GAP, stageTempo } from "@/features/games/climb/engine/climb-level";
import { CLIMB, createClimber, platformX, stepClimber, type ClimbInput, type Platform } from "@/features/games/climb/engine/climb-physics";

const still: ClimbInput = { left: false, right: false, jump: false };
const ground: Platform = { x: 640, h: 0, half: 690 };

function jumpApex(fps: number) {
  const climber = createClimber(640);
  let apex = 0;
  for (let i = 0; i < fps; i += 1) {
    stepClimber(climber, { ...still, jump: true }, [ground], i / fps, 1 / fps);
    apex = Math.max(apex, climber.h);
  }
  return apex;
}

describe("stepClimber", () => {
  it("jumps equally high on slow and fast screens", () => {
    expect(Math.abs(jumpApex(30) - jumpApex(120))).toBeLessThan(4);
  });

  it("passes a ledge from below and lands on it from above", () => {
    const climber = createClimber(640);
    const platforms = [ground, { x: 640, h: 150, half: 75 }];
    let landed = false;
    for (let i = 0; i < 90; i += 1) landed = stepClimber(climber, { ...still, jump: i < 30 }, platforms, i / 60, 1 / 60).landed || landed;
    expect(landed).toBe(true);
    expect(climber).toMatchObject({ standingOn: 1, h: 150 });
  });

  it("holding the button does not jump again, a short press jumps lower", () => {
    const held = createClimber(640);
    let jumps = 0;
    for (let i = 0; i < 180; i += 1) jumps += Number(stepClimber(held, { ...still, jump: true }, [ground], i / 60, 1 / 60).jumped);
    expect(jumps).toBe(1);

    const tapped = createClimber(640);
    let apex = 0;
    for (let i = 0; i < 60; i += 1) {
      stepClimber(tapped, { ...still, jump: i < 4 }, [ground], i / 60, 1 / 60);
      apex = Math.max(apex, tapped.h);
    }
    expect(apex).toBeLessThan(jumpApex(60) * 0.6);
  });

  it("jumps once more in the air, high enough for two ledges but not for three", () => {
    const climber = createClimber(640);
    let apex = 0;
    let jumps = 0;
    for (let i = 0; i < 120; i += 1) {
      // Released for one frame at the top, then pressed two more times.
      const jump = i !== 25 && i !== 45;
      jumps += Number(stepClimber(climber, { ...still, jump }, [ground], i / 60, 1 / 60).jumped);
      apex = Math.max(apex, climber.h);
      if (climber.standingOn !== null) break;
    }
    expect(jumps).toBe(2);
    expect(apex).toBeGreaterThan(2 * 130);
    expect(apex).toBeLessThan(3 * 130);
  });

  it("carries the climber on a moving bridge and stops at the screen edge", () => {
    const bridge: Platform = { x: 640, h: 0, half: 100, move: { range: 100, period: 4 } };
    const climber = createClimber(640);
    for (let i = 0; i < 60; i += 1) stepClimber(climber, still, [bridge], i / 60, 1 / 60);
    expect(climber.standingOn).toBe(0);
    expect(climber.x).toBeCloseTo(platformX(bridge, 1), 3);

    const runner = createClimber(640);
    for (let i = 0; i < 300; i += 1) stepClimber(runner, { ...still, right: true }, [ground], i / 60, 1 / 60);
    expect(runner.x).toBe(CLIMB.worldWidth - CLIMB.edge);
  });

  it.each(Object.values(CLIMB_MAPS))("every ledge of the $id map is reachable from the one below", ({ path }) => {
    for (let i = 1; i < path.length; i += 1) {
      const from = path[i - 1];
      const to = path[i];
      const rise = to.h - from.h;
      const root = CLIMB.jumpSpeed ** 2 - 2 * CLIMB.gravity * rise;
      expect(root, `ledge ${i} is too high`).toBeGreaterThan(0);
      const airTime = (CLIMB.jumpSpeed + Math.sqrt(root)) / CLIMB.gravity;
      // A bridge may be at its far end: the player can wait, so only its nearest position matters.
      const reach = (from.move?.range ?? 0) + (to.move?.range ?? 0) + from.half + to.half;
      expect(Math.abs(to.x - from.x) - reach, `ledge ${i} is too far`).toBeLessThan(airTime * CLIMB.runSpeed * 0.85);
    }
  });

  it("slides further on ice before it stops", () => {
    const slide = (icy: boolean) => {
      const ledge: Platform = { x: 640, h: 0, half: 690, icy };
      const climber = createClimber(300);
      for (let i = 0; i < 60; i += 1) stepClimber(climber, { ...still, right: true }, [ledge], i / 60, 1 / 60);
      const from = climber.x;
      for (let i = 60; i < 180; i += 1) stepClimber(climber, still, [ledge], i / 60, 1 / 60);
      return climber.x - from;
    };
    expect(slide(false)).toBeLessThan(40);
    expect(slide(true)).toBeGreaterThan(70);
    expect(slide(true)).toBeLessThan(100);
    expect(CLIMB_MAPS.ice.path.filter((ledge) => !ledge.icy).map((ledge) => ledge.art)).toEqual(["ground", "summit"]);
  });

  it.each(Object.values(CLIMB_MAPS))("ledges of one height on the $id map either join or leave a gap anyone can see", ({ path }) => {
    for (let i = 1; i < path.length; i += 1) {
      const from = path[i - 1];
      const to = path[i];
      if (from.h !== to.h) continue;
      const gap = Math.abs(to.x - from.x) - from.half - to.half - (from.move?.range ?? 0);
      expect(gap <= 2 * CLIMB.footReach || gap >= GAP.clear - 1, `gap of ${Math.round(gap)} px before ledge ${i}`).toBe(true);
    }
  });

  it("speeds obstacles up on each stage, up to a cap", () => {
    expect(stageTempo(0)).toBe(1);
    expect(stageTempo(2)).toBeGreaterThan(stageTempo(1));
    expect(stageTempo(50)).toBe(1.6);
  });

  it("adds small steps for a run to the side where spread ledges are too far apart", () => {
    const steps = Object.values(CLIMB_MAPS).flatMap(({ path }) => path.filter((p, i) => i > 0 && p.h === path[i - 1].h));
    expect(steps.length).toBeGreaterThan(0);
  });
});
