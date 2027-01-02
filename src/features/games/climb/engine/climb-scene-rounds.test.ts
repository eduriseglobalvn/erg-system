import { describe, expect, it, vi } from "vitest";

import { CLIMB_MAPS } from "@/features/games/climb/engine/climb-level";
import type { RoundKind } from "@/features/games/climb/engine/climb-rounds";
import { ClimbScene, type ClimbEvents } from "@/features/games/climb/engine/climb-scene";

// The round rules need no canvas: only what a scene touches while it pays out is faked.

function open(kind: RoundKind) {
  const events = { onRound: vi.fn(), onHearts: vi.fn(), onQuickIn: vi.fn() };
  const scene = new ClimbScene(CLIMB_MAPS.snow, events as unknown as ClimbEvents, {});
  const picture = { setPosition: () => picture, setFlipX: () => picture, setOrigin: () => picture, originY: 0 };
  Object.assign(scene, { catapult: { body: picture, arm: picture, direction: 1, firedFor: 0 }, puffs: { explode: () => {} } });
  scene["openRound"](kind);
  return { scene, events };
}

describe("finishRound", () => {
  it.each(["START", "QUICK", "HEARTS", "FALL"] as const)("asks %s again and pays nothing without a right answer", (kind) => {
    const { scene, events } = open(kind);
    expect(scene.finishRound(0, 3)).toBeNull();
    expect(events.onRound).toHaveBeenLastCalledWith(kind, true);
    expect(events.onHearts).not.toHaveBeenCalled();
    expect(scene["flight"]).toBeNull();
    // Still open: the next answers count, and end it.
    expect(scene.finishRound(1, 3)).not.toBeNull();
    expect(scene["round"]).toBeNull();
  });

  it("gives one heart for every right answer of a HEARTS round", () => {
    for (const right of [1, 2, 3]) {
      const { scene, events } = open("HEARTS");
      scene.finishRound(right, 3);
      expect(events.onHearts).toHaveBeenLastCalledWith(right, right === 3);
    }
  });

  it("launches higher for more right answers", () => {
    const heights = [1, 2, 3].map((right) => open("START").scene.finishRound(right, 3)!);
    expect(heights[1]).toBeGreaterThan(heights[0]);
    expect(heights[2]).toBeGreaterThan(heights[1]);
  });

  it("gives the shield for a full round of any size, and three hearts at most", () => {
    const { scene, events } = open("HEARTS");
    scene.finishRound(3, 7);
    expect(events.onHearts).toHaveBeenLastCalledWith(3, false);
    const full = open("HEARTS");
    full.scene.finishRound(7, 7);
    expect(full.events.onHearts).toHaveBeenLastCalledWith(3, true);
  });
});
