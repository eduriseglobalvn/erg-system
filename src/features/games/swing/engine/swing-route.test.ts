import { expect, it } from "vitest";

import { PIXELS_PER_METER, RESTS, SUMMIT_METERS, surfaceAt, type Point } from "@/features/games/swing/engine/swing-map";
import { BODY, hangAt, STEP, stepClimber, type HandName } from "@/features/games/swing/engine/swing-physics";

const GRID = 25;
const key = (point: Point) => `${point.x},${point.h}`;

/** Holds from the sea to the summit, each within an easy reach of the one before. */
function findRoute(): Point[] {
  const start = { x: Math.round(RESTS[0].x / GRID) * GRID, h: Math.round(RESTS[0].h / GRID) * GRID };
  const cameFrom = new Map<string, Point | null>([[key(start), null]]);
  const queue = [start];
  for (const at of queue) {
    if (at.h >= SUMMIT_METERS * PIXELS_PER_METER + 10) {
      const route: Point[] = [];
      for (let point: Point | null = at; point; point = cameFrom.get(key(point)) ?? null) route.unshift(point);
      return route;
    }
    for (let dh = 75; dh >= -100; dh -= GRID)
      for (let dx = -100; dx <= 100; dx += GRID) {
        const next = { x: at.x + dx, h: at.h + dh };
        if (Math.hypot(dx, Math.max(0, dh)) > BODY.arm * 0.95 || cameFrom.has(key(next)) || surfaceAt(next.x, next.h) !== "grip") continue;
        cameFrom.set(key(next), at);
        queue.push(next);
      }
  }
  const highest = Math.max(...queue.map((point) => point.h));
  throw new Error(`no way up past ${highest / PIXELS_PER_METER} m, at x ${queue.find((point) => point.h === highest)?.x}`);
}

it("can be climbed from the sea to the summit, hand over hand, without a jump", () => {
  const route = findRoute();
  let climber = hangAt(RESTS[0]);
  let holding: HandName = "left";
  let seconds = 0;
  for (const hold of route.slice(1)) {
    const free: HandName = holding === "left" ? "right" : "left";
    let caught = false;
    for (let i = 0; i < 4 / STEP && !caught; i += 1) {
      const close = Math.hypot(climber[free].x - hold.x, climber[free].h - hold.h) < 12;
      climber = stepClimber(climber, { left: holding === "left" || close, right: holding === "right" || close, jump: false, aim: hold }, surfaceAt);
      caught = climber[free].holds;
      seconds += STEP;
    }
    expect(caught, `stuck before ${JSON.stringify(hold)}: ${JSON.stringify(climber)}`).toBe(true);
    holding = free;
  }
  expect(climber[holding].h).toBeGreaterThanOrEqual(SUMMIT_METERS * PIXELS_PER_METER);
  console.info(`${route.length} holds, ${Math.round(seconds)} s`);
});
