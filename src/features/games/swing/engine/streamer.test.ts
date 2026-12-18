import { describe, expect, it } from "vitest";

import { bend } from "@/features/games/swing/engine/streamer";

const down = () => ({ x: 0.3, y: 1 });

describe("bend", () => {
  it("hangs at rest, flies up in a fall, and neighbouring links never break apart", () => {
    const links = Array.from({ length: 12 }, () => ({ x: 0, y: 0 }));
    bend(links, down, { x: 0, y: 0 }, 0, Infinity);
    expect(links[11]).toEqual({ x: 0.3, y: 1 });

    for (let frame = 0; frame < 90; frame += 1) {
      bend(links, down, { x: 0, y: 900 }, 2.4, 1 / 60);
      const angles = links.map((link) => Math.atan2(link.y, link.x));
      for (let i = 1; i < angles.length; i += 1) expect(Math.abs(angles[i] - angles[i - 1])).toBeLessThan(0.8);
    }
    expect(links[11].y).toBeLessThan(0);
  });
});
