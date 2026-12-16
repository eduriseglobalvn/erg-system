import { describe, expect, it } from "vitest";

import { crackState, hazardHit, LASER, laserState, sawAt, snowmanAt, type Hazard } from "@/features/games/climb/engine/climb-hazards";
import { SNOW_MAP } from "@/features/games/climb/engine/climb-level";

describe("climb hazards", () => {
  it("a fence hurts on the ground and can be jumped", () => {
    const fence: Hazard = { kind: "fence", x: 500, h: 100 };
    expect(hazardHit(fence, { x: 480, h: 100 }, 0)).not.toBeNull();
    expect(hazardHit(fence, { x: 500, h: 170 }, 0)).toBeNull();
    expect(hazardHit(fence, { x: 600, h: 100 }, 0)).toBeNull();
  });

  it("a laser warns before it burns", () => {
    const laser = { kind: "laser", x: 500, h: 0 } as const;
    expect(laserState(laser, 0)).toBe("off");
    expect(laserState(laser, LASER.off + 0.1)).toBe("warn");
    expect(hazardHit(laser, { x: 500, h: 0 }, LASER.off + 0.1)).toBeNull();
    expect(hazardHit(laser, { x: 500, h: 0 }, LASER.off + LASER.warn + 0.1)).not.toBeNull();
  });

  it("a saw shuttles between its two ends", () => {
    const saw = { kind: "saw", x: 100, h: 0, to: { x: 100, h: 200 }, period: 4 } as const;
    expect(sawAt(saw, 0).h).toBeCloseTo(0);
    expect(sawAt(saw, 2).h).toBeCloseTo(200);
    expect(hazardHit(saw, { x: 100, h: 180 }, 0)).toBeNull();
    expect(hazardHit(saw, { x: 100, h: 180 }, 2)).not.toBeNull();
  });

  it("a snowman aims first, and only its ball hurts", () => {
    const snowman = { kind: "snowman", x: 100, h: 0, facing: 1 } as const;
    expect(snowmanAt(snowman, 0.1)).toEqual({ armed: true, ball: null });
    const { ball } = snowmanAt(snowman, 1.2);
    expect(hazardHit(snowman, { x: ball!.x, h: ball!.h - 60 }, 1.2)).toEqual(ball);
    expect(hazardHit(snowman, { x: 100, h: 0 }, 1.2)).toBeNull();
  });

  it("a cracked ledge shakes, breaks and grows back", () => {
    expect([undefined, 0.5, 2, 10].map(crackState)).toEqual(["whole", "shaking", "gone", "whole"]);
  });
});

describe("snow map", () => {
  it("fences, lasers and snowmen stand on a ledge", () => {
    const ledges = [...SNOW_MAP.path, ...SNOW_MAP.side];
    for (const hazard of SNOW_MAP.hazards) {
      if (hazard.kind === "saw") continue;
      expect(ledges.some((ledge) => ledge.h === hazard.h && Math.abs(ledge.x - hazard.x) < ledge.half)).toBe(true);
    }
  });
});
