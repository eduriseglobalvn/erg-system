import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { roamMs, roamTarget, usePetRoam } from "./use-pet-roam";

describe("pet roam", () => {
  const view = { width: 1000, height: 800 };
  const size = { width: 96, height: 122 };

  it("runs a good way sideways on about the same line, inside the lower half of the window", () => {
    for (const from of [{ x: 8, y: 654 }, { x: 450, y: 500 }, { x: 896, y: 400 }]) {
      for (const pick of [0, 0.25, 0.5, 0.75, 0.999]) {
        const to = roamTarget(() => pick, from, view, size, 24);
        const across = Math.abs(to.x - from.x);
        expect(across).toBeGreaterThanOrEqual(266);
        expect(Math.abs(to.y - from.y)).toBeLessThanOrEqual(across * 0.15 + 1);
        expect(to.x).toBeGreaterThanOrEqual(8);
        expect(to.x).toBeLessThanOrEqual(896);
        expect(to.y).toBeGreaterThanOrEqual(400);
        expect(to.y).toBeLessThanOrEqual(654);
      }
    }
  });

  it("comes down from the headings, and still gets a point in a window shorter than itself", () => {
    expect(roamTarget(() => 0.5, { x: 450, y: 20 }, view, size, 24).y).toBe(400);
    expect(roamTarget(() => 1, { x: 8, y: 8 }, { width: 90, height: 100 }, size, 24)).toEqual({ x: 8, y: 8 });
  });

  it("runs at a speed that fits its size, never shorter than a hop or longer than a few seconds", () => {
    expect(roamMs({ x: 0, y: 0 }, { x: 440, y: 0 }, 200)).toBe(1000);
    expect(roamMs({ x: 0, y: 0 }, { x: 10, y: 0 }, 200)).toBe(400);
    expect(roamMs({ x: 0, y: 0 }, { x: 5000, y: 0 }, 200)).toBe(4000);
  });
});

describe("a run that is interrupted", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("comes back at rest where the run ended when the PET was off the page meanwhile", () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0);
    const el = document.body.appendChild(document.createElement("div"));
    el.getBoundingClientRect = () => ({ left: 700, top: 600, width: 200, height: 226 }) as DOMRect;
    const box = { current: el };
    const { result, rerender } = renderHook(({ on }) => usePetRoam(on, box, 24)[0], { initialProps: { on: true } });
    act(() => vi.advanceTimersByTime(5_100));
    const end = result.current!.spot;
    el.remove();
    rerender({ on: false });
    rerender({ on: true });
    expect(result.current).toMatchObject({ moving: false, from: end, spot: end });
  });

  it("stops where the PET is on the screen, not at the end of its run", () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0);
    const el = document.body.appendChild(document.createElement("div"));
    let left = 700;
    el.getBoundingClientRect = () => ({ left, top: 600, width: 200, height: 226 }) as DOMRect;
    const box = { current: el };
    const { result, rerender } = renderHook(({ on }) => usePetRoam(on, box, 24)[0], { initialProps: { on: true } });
    act(() => vi.advanceTimersByTime(5_100));
    expect(result.current).toMatchObject({ moving: true, from: { x: 700, y: 600 } });
    left = 520;
    rerender({ on: false });
    expect(result.current).toMatchObject({ moving: false, ms: 0, from: { x: 520, y: 600 }, spot: { x: 520, y: 600 } });
  });
});
