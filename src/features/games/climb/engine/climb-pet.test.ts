import { describe, expect, it } from "vitest";

import { PET_SHOTS, readPetLook } from "@/features/games/climb/engine/climb-pet";
import { readRopeMessage } from "@/features/games/climb/engine/climb-rope";

describe("a PET as the climber", () => {
  it("reads only a species and level this LMS knows", () => {
    expect(readPetLook("shiba:3")).toEqual({ species: "shiba", level: 3 });
    for (const bad of ["shiba", "shiba:0", "shiba:7", "shiba:1.5", "dragon:2", "", null, 3]) expect(readPetLook(bad)).toBeNull();
  });

  it("has a shot for each of the knight's 26 frames", () => {
    expect(PET_SHOTS).toHaveLength(26);
    expect(PET_SHOTS[12].clip).toBe("idle");
    expect(PET_SHOTS[22]).toEqual({ clip: "jump", at: 0.5 });
  });

  it("travels to roped mates with the position, and an odd value is dropped", () => {
    const state = { x: 1, h: 2, facing: 1, mode: "free", ledge: 0, holds: true, opening: null, by: null };
    expect(readRopeMessage({ type: "state", state: { ...state, pet: "soi:2" } }, 5)).toMatchObject({ state: { pet: "soi:2" } });
    const plain = readRopeMessage({ type: "state", state: { ...state, pet: { evil: true } } }, 5);
    expect(plain && plain.type === "state" && "pet" in plain.state).toBe(false);
  });
});
