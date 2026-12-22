import { describe, expect, it } from "vitest";

import { ballComes, edgeMark, MARK, type View } from "@/features/games/climb/engine/climb-edge";
import { THROWER } from "@/features/games/climb/engine/climb-hazards";

const view: View = { x: 1000, y: -500, width: 800, height: 400 };
const mark = () => ({ x: 0, y: 0, angle: 0 });

describe("the arrow for a ball from off screen", () => {
  it("is not there for a spot on screen", () => {
    expect(edgeMark(view, 1300, -400, mark())).toBe(false);
  });

  it("sits on the side the spot is on and points at it", () => {
    const left = mark();
    expect(edgeMark(view, 0, -500, left)).toBe(true);
    expect(left.x).toBe(600 + MARK.inset);
    expect(Math.abs(left.angle)).toBeCloseTo(Math.PI);
    const right = mark();
    edgeMark(view, 2000, -500, right);
    expect(right).toMatchObject({ x: 1400 - MARK.inset, angle: 0 });
  });

  it("stays clear of the panel and the buttons on the sides", () => {
    const above = mark();
    edgeMark(view, 0, -2000, above);
    expect(above.y).toBe(-700 + view.height * MARK.top);
    expect(above.angle).toBeLessThan(0);
    const below = mark();
    edgeMark(view, 0, 2000, below);
    expect(below.y).toBe(-300 - view.height * MARK.bottom);
  });

  it("goes to the top edge for a spot straight above", () => {
    const up = mark();
    edgeMark(view, 1100, -2000, up);
    expect(up).toMatchObject({ x: 1100, y: -700 + MARK.inset });
    expect(up.angle).toBeCloseTo(-Math.PI / 2);
  });

  it("only warns of a ball that will cross the screen", () => {
    const h = 500 - THROWER.handHeight;
    expect(ballComes(view, { x: 200, h, facing: 1 }, 0)).toBe(true);
    expect(ballComes(view, { x: 200, h, facing: -1 }, 0)).toBe(false);
    expect(ballComes(view, { x: -2000, h, facing: 1 }, 0)).toBe(false);
  });
});
