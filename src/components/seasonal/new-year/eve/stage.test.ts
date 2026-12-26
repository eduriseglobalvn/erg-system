import { expect, it } from "vitest";

import { boatAt, isPhone, stageFor } from "./stage";

const screen = (w: number, h: number) => stageFor({ w, h, phone: isPhone(w, h) });

it.each([[667, 331], [844, 340]])("leaves a phone held sideways its sky and river (%sx%s)", (w, h) => {
  const g = screen(w, h);
  expect(g.quay).toBeLessThan(0.85 * h);
  expect(g.sky).toBeGreaterThanOrEqual(0.4 * h);
  // the top of the poles stays under the number counted down
  const boat = boatAt(g);
  expect(boat.top + 22 * boat.k).toBeGreaterThan(g.countTop + 27 + g.numSize * 1.05);
  // wide picture and desktop layout, a phone's share of sparks
  expect([g.phone, g.lite]).toEqual([false, true]);
});

it.each([
  [375, 667, { phone: true, lite: true, quay: 467, sky: 317, numSize: 158, countTop: 66, textY: 190.2 }],
  [768, 1024, { phone: false, lite: false, quay: 717, sky: 573.09375, numSize: 300, countTop: 98.00875000000002, textY: 315.2015625 }],
  [1280, 800, { phone: false, lite: false, quay: 580, sky: 366.6666666666667, numSize: 205, countTop: 49.56666666666669, textY: 201.66666666666669 }],
])("keeps the upright phone, tablet and desktop as they were (%sx%s)", (w, h, numbers) => {
  expect(screen(w, h)).toMatchObject(numbers);
});

it("can stand the narrow picture on a screen turned sideways, until the wide one is here", () => {
  const g = stageFor({ w: 667, h: 331, phone: true });
  expect(g.quay).toBeLessThan(0.85 * 331);
  expect(g.sky).toBeGreaterThanOrEqual(0.3 * 331);
});
