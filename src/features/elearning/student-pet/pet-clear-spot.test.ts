import { expect, it } from "vitest";

import { clearest, hiddenControls } from "./pet-clear-spot";

const size = { width: 100, height: 100 };
const button = { left: 300, right: 400, top: 500, bottom: 540 };

it("measures how much of the page's buttons the PET hides", () => {
  expect(hiddenControls({ x: 0, y: 500 }, size, [button])).toBe(0);
  expect(hiddenControls({ x: 300, y: 480 }, size, [button])).toBeCloseTo(0.56);
});

it("keeps the first place unless another hides less", () => {
  const right = { x: 300, y: 480 };
  const left = { x: 8, y: 480 };
  expect(clearest([right, left], size, [button])).toEqual(left);
  expect(clearest([right, left], size, [])).toEqual(right);
});
