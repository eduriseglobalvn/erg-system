import { expect, it } from "vitest";

import { buildShow, inAir, keepRatio, skipped, type Point, type Show } from "./show";

const aliveAt = (show: Show, t: number) => show.bursts.filter((b) => inAir(b, t - b.t));
const words: Point[] = Array.from({ length: 300 }, (_, i) => [(i % 30) * 8 - 120, Math.floor(i / 30) * 8 - 40]);
const sizes = [{ w: 1366, h: 768, phone: false }, { w: 375, h: 667, phone: true }];
const seconds = (from: number, to: number) => Array.from({ length: Math.round((to - from) * 4) + 1 }, (_, i) => from + i / 4);

it.each(sizes)("never starts more than 3 large bursts within a second ($w)", (size) => {
  const starts = [...new Set(buildShow(size, words).bursts.filter((b) => b.t < 30 && b.weight >= 0.45).map((b) => b.t))].sort((a, b) => a - b);
  starts.forEach((t, i) => i >= 3 && expect(t - starts[i - 3]!).toBeGreaterThanOrEqual(0.999));
});

it.each(sizes)("keeps at least two bursts in the air from second 4 to 13 ($w)", (size) => {
  const show = buildShow(size, words);
  for (const t of seconds(4, 13)) expect(aliveAt(show, t).filter((b) => t - b.t > 0.05 && t - b.t < b.life).length).toBeGreaterThanOrEqual(2);
});

it("is the same show every time", () => {
  expect(buildShow(sizes[0]!, words)).toEqual(buildShow(sizes[0]!, words));
});

it.each(sizes)("draws no more sparks than the screen can hold ($w)", (size) => {
  const show = buildShow(size, words);
  const cap = size.phone ? 350 : 900;
  for (const t of seconds(0, 30)) {
    const alive = aliveAt(show, t);
    const keep = keepRatio(alive.reduce((n, b) => n + b.parts.length, 0), size.phone);
    const drawn = alive.reduce((n, b) => n + b.parts.filter((_, i) => !skipped(i, keep)).length, 0);
    // each burst rounds its own share, hence the margin
    expect(drawn).toBeLessThanOrEqual(cap * 1.05);
  }
});
