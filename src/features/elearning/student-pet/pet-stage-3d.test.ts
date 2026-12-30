import { Box3, BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { petFrameDue, spreadCape } from "./pet-stage-3d";

/** Drawings in one second on a display, with timestamps as browsers round them. */
function drawings(hz: number, saving: boolean) {
  let last = 0;
  let count = 0;
  for (let i = 1; i <= hz; i++) {
    const now = Math.round((i * 10_000) / hz) / 10;
    if (!petFrameDue(now - last, saving)) continue;
    last = now;
    count++;
  }
  return count;
}

describe("PET drawing pace", () => {
  it("draws on every frame of a 60 Hz screen and at most about 75 times a second on faster ones", () => {
    expect(drawings(60, false)).toBe(60);
    expect(drawings(120, false)).toBe(60);
    expect(drawings(144, false)).toBe(72);
  });

  it("draws on every second frame, not every third, where it saves work", () => {
    expect(drawings(60, true)).toBe(30);
    expect(drawings(120, true)).toBe(30);
  });
});

describe("spreadCape", () => {
  const body = new Box3(new Vector3(-50, 0, -20), new Vector3(50, 100, 20));
  const cape = () => {
    const geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute([-20, 60, 0, 20, 60, 0, -20, 30, 0, 20, 30, 0], 3));
    return new Mesh(geometry, new MeshStandardMaterial({ name: "wear_cape_red" }));
  };

  it("spreads the hem past the body and leaves the neck in place", () => {
    const mesh = cape();
    spreadCape(mesh, body, "meo");
    const at = mesh.geometry.getAttribute("position");
    expect([at.getX(0), at.getY(0)]).toEqual([-20, 60]);
    expect(at.getX(3)).toBeCloseTo(42);
    expect(at.getY(3)).toBeCloseTo(10);
  });

  it("gives a red PET a cape of another colour", () => {
    const [plain, red] = [cape(), cape()];
    spreadCape(plain, body, "meo");
    spreadCape(red, body, "ronglua");
    const [a, b] = [plain, red].map((mesh) => mesh.geometry.getAttribute("color"));
    expect(a.getX(0)).toBeGreaterThan(a.getZ(0));
    expect(b.getZ(0)).toBeGreaterThan(b.getX(0));
  });
});
