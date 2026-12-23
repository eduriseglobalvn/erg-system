import { describe, expect, it } from "vitest";

import { CLIMB_MAPS, flowAt, GAP, stageTempo, WATER, type ClimbMap } from "@/features/games/climb/engine/climb-level";
import { CLIMB, createClimber, mirrored, platformX, stepClimber, STILL, type ClimbInput, type Flow, type Platform } from "@/features/games/climb/engine/climb-physics";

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

/** Highest point of a jump from the ground with a second jump at the top of the first. */
function doubleApex(flow: Flow) {
  const climber = createClimber(640);
  let apex = 0;
  let released = false;
  for (let i = 0; i < 400 && (i === 0 || climber.standingOn === null); i += 1) {
    // Let go once at the top, then press again.
    const letGo: boolean = !released && climber.vh <= 0 && i > 0;
    released = released || letGo;
    stepClimber(climber, { ...still, jump: !letGo }, [ground], i / 60, 1 / 60, undefined, 0, flow);
    apex = Math.max(apex, climber.h);
  }
  return apex;
}

/** A plain player on the way from ledge `i - 1` to ledge `i`: runs there, jumps `lead` px before the edge and once more when the upward speed is down to `again`. */
function reaches(map: ClimbMap, i: number, lead: number, again: number): boolean {
  const from = map.path[i - 1];
  const to = map.path[i];
  const side = Math.sign(to.x - from.x) || 1;
  const climber = createClimber(from.x);
  Object.assign(climber, { h: from.h, standingOn: i - 1 });
  let jumps = 0;
  for (let frame = 0; frame < 300; frame += 1) {
    const over = Math.abs(climber.x - to.x) < to.half * 0.6;
    let jump = jumps > 0;
    if (climber.standingOn === i - 1) jump = over || (climber.x - from.x) * side >= from.half - lead;
    else if (jumps === 1 && climber.vh <= again) jump = false;
    if (jump && !climber.jumpHeld) jumps += 1;
    stepClimber(climber, { left: !over && side < 0, right: !over && side > 0, jump }, map.path, frame / 60, 1 / 60, undefined, 0, flowAt(map, climber.x, climber.h));
    // Bubbles may carry past the ledge: further up counts too.
    if (climber.standingOn !== null && climber.standingOn >= i) return true;
  }
  return false;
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

  it("is thrown three ledges up by a springy ledge, and never stands on it", () => {
    const climber = createClimber(640);
    climber.h = 60;
    climber.standingOn = null;
    let apex = 0;
    let bounces = 0;
    for (let i = 0; i < 60; i += 1) {
      bounces += Number(stepClimber(climber, still, [{ ...ground, bouncy: true }], i / 60, 1 / 60).bounced);
      if (bounces) apex = Math.max(apex, climber.h);
      expect(climber.standingOn).toBeNull();
    }
    expect(bounces).toBe(1);
    expect(apex).toBeGreaterThan(3 * 130);
    expect(apex).toBeLessThan(4 * 130);
  });

  it("a springy cloud of the cloud map throws straight up onto the ledge three above it", () => {
    const { path } = CLIMB_MAPS.cloud;
    const pad = path.map((ledge) => ledge.bouncy).lastIndexOf(true);
    const climber = createClimber(path[pad].x);
    Object.assign(climber, { h: path[pad].h + 40, standingOn: null });
    for (let i = 0; i < 120 && climber.standingOn === null; i += 1) stepClimber(climber, still, path, i / 60, 1 / 60);
    expect(climber.standingOn).not.toBeNull();
    expect(path[climber.standingOn!].h).toBe(path[pad].h + 3 * 130);
  });

  it("is carried by a conveyor while standing on it", () => {
    const belt: Platform = { ...ground, belt: -140 };
    const climber = createClimber(640);
    for (let i = 0; i < 60; i += 1) stepClimber(climber, still, [belt], i / 60, 1 / 60);
    expect(climber.x).toBeCloseTo(500, 3);
    climber.standingOn = null;
    climber.h = 400;
    stepClimber(climber, still, [belt], 1, 1 / 60);
    expect(climber.x).toBeCloseTo(500, 3);
  });

  it("is pushed by the wind on a ledge and in the air, and can run against it", () => {
    const blown = (input: ClimbInput, h: number) => {
      const climber = createClimber(640);
      Object.assign(climber, { h, standingOn: h === 0 ? 0 : null });
      for (let i = 0; i < 30; i += 1) stepClimber(climber, input, [ground], i / 60, 1 / 60, undefined, 170);
      return climber.x - 640;
    };
    expect(blown(still, 0)).toBeCloseTo(85, 3);
    expect(blown(still, 2000)).toBeCloseTo(85, 3);
    expect(blown({ ...still, left: true }, 0)).toBeLessThan(-100);
  });

  it("only the storm and the second thunder map have wind", () => {
    expect(Object.values(CLIMB_MAPS).filter((map) => map.wind).map((map) => map.id)).toEqual(["storm", "thunder2"]);
  });

  it("in light gravity a jump reaches as high but stays in the air longer", () => {
    const flight = (flow: Flow) => {
      const climber = createClimber(640);
      let apex = 0;
      let frames = 0;
      for (let i = 0; i < 300 && (i < 2 || climber.standingOn === null); i += 1) {
        stepClimber(climber, { ...still, jump: true }, [ground], i / 60, 1 / 60, undefined, 0, flow);
        apex = Math.max(apex, climber.h);
        frames = i;
      }
      return { apex, frames };
    };
    const land = flight(STILL);
    const light = flight(flowAt(CLIMB_MAPS.sea2, 640, 0));
    expect(Math.abs(light.apex - land.apex)).toBeLessThan(land.apex * 0.03);
    expect(light.frames).toBeGreaterThan(land.frames * 1.2);
  });

  it("a ticking bridge holds still between its jerks", () => {
    const bridge: Platform = { x: 640, h: 0, half: 100, move: { range: 70, period: 6, tick: true } };
    const eighth = 6 / 8;
    expect(platformX(bridge, eighth * 0.5)).toBe(platformX(bridge, eighth * 0.9));
    expect(platformX(bridge, eighth * 1.05)).not.toBe(platformX(bridge, eighth * 0.9));
  });

  it("under water two jumps reach three ledges up but never four, and sinking is slow", () => {
    expect(doubleApex(STILL)).toBeLessThan(3 * 130);
    expect(doubleApex(WATER.sea)).toBeGreaterThan(3 * 130);
    expect(doubleApex(WATER.sea)).toBeLessThan(4 * 130);
    const climber = createClimber(640);
    Object.assign(climber, { h: 5000, standingOn: null });
    for (let i = 0; i < 120; i += 1) stepClimber(climber, still, [ground], i / 60, 1 / 60, undefined, 0, WATER.sea);
    expect(climber.vh).toBe(-CLIMB.maxFall * WATER.sea.fall);
  });

  it("a jump inside falling water does not reach the next ledge", () => {
    const apex = (flow: Flow) => {
      const climber = createClimber(640);
      let top = 0;
      for (let i = 0; i < 60; i += 1) {
        stepClimber(climber, { ...still, jump: true }, [ground], i / 60, 1 / 60, undefined, 0, flow);
        top = Math.max(top, climber.h);
      }
      return top;
    };
    expect(apex(STILL)).toBeGreaterThan(130);
    expect(apex(WATER.stream)).toBeLessThan(130);
  });

  it("bubbles take a climber off the ledge and carry them up at a steady speed", () => {
    const climber = createClimber(640);
    const lift: Flow = { ...WATER.sea, lift: WATER.bubble };
    for (let i = 0; i < 60; i += 1) stepClimber(climber, still, [ground], i / 60, 1 / 60, undefined, 0, lift);
    expect(climber.standingOn).toBeNull();
    expect(climber.vh).toBe(WATER.bubble);
    expect(climber.h).toBeGreaterThan(300);
    expect(climber.h).toBeLessThan(WATER.bubble);
  });

  it("the water of a map acts only inside its columns", () => {
    const column = { x: 500, half: 60, h: 100, top: 400 };
    const base: ClimbMap = { id: "snow", path: [], side: [], hazards: [], hearts: [] };
    expect(flowAt(base, 500, 200)).toBe(STILL);
    expect(flowAt({ ...base, sunk: true }, 500, 200)).toBe(WATER.sea);
    expect(flowAt({ ...base, streams: [column] }, 500, 200)).toBe(WATER.stream);
    expect(flowAt({ ...base, streams: [column] }, 570, 200)).toBe(STILL);
    expect(flowAt({ ...base, sunk: true, bubbles: [column] }, 540, 100).lift).toBe(WATER.bubble);
    expect(flowAt({ ...base, sunk: true, bubbles: [column] }, 540, 400)).toBe(WATER.sea);
  });

  it.each(Object.values(CLIMB_MAPS).filter((map) => map.sunk || map.streams))("a plain player gets up every ledge of the $id map through its water", (map) => {
    for (let i = 1; i < map.path.length; i += 1) {
      const ways = [0, 14, 30, 60].flatMap((lead) => [300, 0, -300, -600].map((again) => reaches(map, i, lead, again)));
      // More than one lucky timing: a quarter of the ways tried.
      expect(ways.filter(Boolean).length, `ledge ${i}`).toBeGreaterThanOrEqual(4);
    }
  });

  it("the falls of the waterfall map run through the gaps of the route, and one bank of each crossing is wet moss", () => {
    const { path, streams } = CLIMB_MAPS.waterfall;
    const crossings = path.flatMap((to, i) => (i > 0 && streams!.some(({ x }) => (path[i - 1].x - x) * (to.x - x) < 0) ? [[path[i - 1], to]] : []));
    expect(crossings).toHaveLength(4);
    for (const stream of streams!) for (const ledge of path.slice(1)) expect(Math.abs(ledge.x - stream.x), `ledge at ${ledge.h}`).toBeGreaterThan(ledge.half + stream.half);
    for (const banks of crossings) expect(banks.filter((ledge) => ledge.icy)).toHaveLength(1);
    expect(path.filter((ledge) => ledge.icy).every((ledge) => ledge.art === "ledge-moss")).toBe(true);
  });

  it("each column of bubbles of the sea map starts on a ledge and sets the climber down two ledges higher", () => {
    const map = CLIMB_MAPS.sea;
    for (const column of map.bubbles!) {
      const base = map.path.findIndex((ledge) => ledge.h === column.h && Math.abs(ledge.x - column.x) + column.half <= ledge.half + CLIMB.footReach);
      expect(base, `column at ${column.h}`).toBeGreaterThan(0);
      const climber = createClimber(column.x);
      Object.assign(climber, { h: column.h, standingOn: base });
      for (let i = 0; i < 180; i += 1) stepClimber(climber, still, map.path, i / 60, 1 / 60, undefined, 0, flowAt(map, climber.x, climber.h));
      expect(climber.standingOn).not.toBeNull();
      expect(map.path[climber.standingOn!].h).toBe(column.h + 2 * 130);
    }
  });

  it("the gears of the clock map turn alternately left and right, and a pendulum swings low over two of them", () => {
    const { path, hazards } = CLIMB_MAPS.clock;
    const gears = path.filter((ledge) => ledge.belt);
    expect(gears.map((ledge) => Math.sign(ledge.belt!))).toEqual([-1, 1, -1, 1, -1]);
    const lows = hazards.flatMap((hazard) => (hazard.kind === "log" ? [hazard.h - hazard.length] : []));
    expect(lows.map((low) => gears.some((ledge) => ledge.h === low - 90))).toEqual([true, true]);
  });

  it("a web slows the run, and the first jump in it only tears the feet free", () => {
    const web: Platform = { ...ground, sticky: true };
    const run = (ledge: Platform) => {
      const climber = createClimber(300);
      for (let i = 0; i < 60; i += 1) stepClimber(climber, { ...still, right: true }, [ledge], i / 60, 1 / 60);
      return climber.vx;
    };
    expect(run(web)).toBeCloseTo(run(ground) * CLIMB.webRun);

    const climber = createClimber(640);
    const press = (jump: boolean, frame: number) => stepClimber(climber, { ...still, jump }, [web], frame / 60, 1 / 60);
    expect(press(true, 0)).toMatchObject({ tore: true, jumped: false });
    // Holding the button does not jump: it takes a second press.
    for (let i = 1; i < 20; i += 1) expect(press(true, i).jumped).toBe(false);
    expect(climber.standingOn).toBe(0);
    press(false, 20);
    expect(press(true, 21)).toMatchObject({ tore: false, jumped: true });
    // Back in the web after the jump, the feet stick again.
    for (let i = 22; i < 120 && climber.standingOn === null; i += 1) press(false, i);
    expect(climber).toMatchObject({ standingOn: 0, torn: false });
  });

  it("the feet go down with a ledge that sinks", () => {
    const ledge: Platform = { x: 640, h: 300, half: 100 };
    const climber = createClimber(640);
    Object.assign(climber, { h: 300 });
    ledge.h = 280;
    stepClimber(climber, still, [ledge], 0, 1 / 60);
    expect(climber).toMatchObject({ standingOn: 0, h: 280 });
  });

  it("swaps left and right for a dizzy climber", () => {
    expect(mirrored({ left: true, right: false, jump: true })).toEqual({ left: false, right: true, jump: true });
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
