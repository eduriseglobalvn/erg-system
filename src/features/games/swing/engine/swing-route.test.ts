import { describe, expect, it } from "vitest";

import terrain from "@/features/games/swing/assets/terrain.json";
import { CHUNK, chunkSurfaceAt, createCliff, forgiving, PIXELS_PER_METER, SEAMS, type Point, type Surface } from "@/features/games/swing/engine/swing-map";
import { BODY, hangAt, STEP, stepClimber, type HandName } from "@/features/games/swing/engine/swing-physics";

const GRID = 25;
const REACH = BODY.arm * 0.95;
const key = (point: Point) => `${point.x},${point.h}`;
const snap = (point: Point) => ({ x: Math.round(point.x / GRID) * GRID, h: Math.round(point.h / GRID) * GRID });

/** Holds from a start until `done`, each within an easy reach of the one before. */
function findRoute(surfaceAt: (x: number, h: number) => Surface, start: Point, done: (at: Point) => boolean): Point[] {
  const first = snap(start);
  const cameFrom = new Map<string, Point | null>([[key(first), null]]);
  const queue = [first];
  for (const at of queue) {
    if (done(at)) {
      const route: Point[] = [];
      for (let point: Point | null = at; point; point = cameFrom.get(key(point)) ?? null) route.unshift(point);
      return route;
    }
    for (let dh = 75; dh >= -100; dh -= GRID)
      for (let dx = -100; dx <= 100; dx += GRID) {
        const next = { x: at.x + dx, h: at.h + dh };
        if (Math.hypot(dx, Math.max(0, dh)) > REACH || cameFrom.has(key(next)) || surfaceAt(next.x, next.h) !== "grip") continue;
        cameFrom.set(key(next), at);
        queue.push(next);
      }
  }
  const highest = Math.max(...queue.map((point) => point.h));
  throw new Error(`no way up past ${highest} px, at x ${queue.find((point) => point.h === highest)?.x}`);
}

const low = SEAMS.filter((seam) => seam.h < CHUNK.height / 2);
const high = SEAMS.filter((seam) => seam.h > CHUNK.height / 2);
// The next chunk only promises its seam holds, so a route must end within reach of one of them.
const nearTopSeam = (at: Point) => high.some((seam) => Math.hypot(at.x - seam.x, Math.max(0, seam.h - at.h)) <= REACH);

describe("every chunk", () => {
  terrain.chunks.forEach((chunk, i) => {
    it(`${chunk.name} can be climbed from a seam below to a seam above`, () => {
      const starts = chunk.tier === "base" ? chunk.rests.slice(0, 1) : low;
      for (const start of starts) expect(findRoute(forgiving((x, h) => chunkSurfaceAt(i, x, h)), start, nearTopSeam).length).toBeGreaterThan(1);
    });
  });

  it("reaches the next chunk across every seam, whatever comes next", () => {
    for (const top of high) {
      const bottom = low.find((seam) => seam.x === top.x)!;
      expect(Math.hypot(0, bottom.h + CHUNK.height - top.h)).toBeLessThanOrEqual(REACH);
    }
  });
});

it("can be climbed past 60 m, hand over hand, without a jump", () => {
  const cliff = createCliff(3);
  const goal = 60 * PIXELS_PER_METER;
  const start = cliff.restsUpTo(0)[0];
  // A player keeps clear of slick rock, so this route does too: a hand pressed down slides a little before it holds.
  const clear = (x: number, h: number): Surface =>
    [[0, 0], [GRID, 0], [-GRID, 0], [0, GRID], [0, -GRID]].some(([dx, dh]) => cliff.surfaceAt(x + dx, h + dh) === "slick") ? "slick" : cliff.surfaceAt(x, h);
  const route = findRoute(clear, start, (at) => at.h >= goal);
  let climber = hangAt(start);
  let holding: HandName = "left";
  let seconds = 0;
  for (const hold of route.slice(1)) {
    const free: HandName = holding === "left" ? "right" : "left";
    let caught = false;
    for (let i = 0; i < 4 / STEP && !caught; i += 1) {
      const close = Math.hypot(climber[free].x - hold.x, climber[free].h - hold.h) < 12;
      climber = stepClimber(climber, { left: holding === "left" || close, right: holding === "right" || close, jump: false, aim: hold }, cliff.surfaceAt);
      caught = climber[free].holds;
      seconds += STEP;
    }
    expect(caught, `stuck before ${JSON.stringify(hold)}: ${JSON.stringify(climber)}`).toBe(true);
    holding = free;
  }
  // The hand closes on the edge of the last hold, up to a grid step short of its middle.
  expect(climber[holding].h).toBeGreaterThanOrEqual(goal - GRID);
  console.info(`${route.length} holds, ${Math.round(seconds)} s`);
});
