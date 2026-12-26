// What stands in the water of some levels: rocks of coral, stone, ice or lava, and the treasure a shell found. One square each.
import { BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, DodecahedronGeometry, IcosahedronGeometry, OctahedronGeometry, SphereGeometry } from "three";

import type { RockLook } from "@/features/games/sea/engine/sea-levels";
import { fuse, tinted } from "@/features/games/sea/engine/sea-ships";

const boulder = (size: number, color: string, x: number, y: number, z: number, flat = 0.7) => tinted(new DodecahedronGeometry(size).scale(1, flat, 1), color, x, y, z, [x * 3, z * 5, 0]);

function stone(): BufferGeometry {
  const parts = [boulder(0.42, "hsl(32, 16%, 46%)", 0, 0.02, 0), boulder(0.25, "hsl(30, 14%, 56%)", 0.22, 0.16, -0.12), boulder(0.18, "hsl(28, 18%, 38%)", -0.28, 0.05, 0.22), tinted(new SphereGeometry(0.29, 9, 6).scale(1, 0.42, 1), "hsl(110, 42%, 42%)", -0.06, 0.29, 0.02)];
  // A palm that leans over the water.
  for (let step = 0; step < 4; step++) parts.push(tinted(new CylinderGeometry(0.035, 0.045, 0.2, 6), step % 2 ? "hsl(28, 44%, 40%)" : "hsl(28, 40%, 48%)", -0.08 - step * 0.035, 0.46 + step * 0.17, 0.02, [0, 0, 0.2]));
  for (let leaf = 0; leaf < 6; leaf++) {
    const angle = (leaf / 6) * Math.PI * 2;
    parts.push(tinted(new ConeGeometry(0.075, 0.44, 4).rotateZ(-Math.PI / 2 - 0.42).translate(0.2, 0, 0).rotateY(angle), leaf % 2 ? "hsl(118, 52%, 36%)" : "hsl(104, 56%, 44%)", -0.2, 1.08, 0.02));
  }
  return fuse(parts);
}

function coral(): BufferGeometry {
  const colors = ["hsl(348, 84%, 66%)", "hsl(20, 92%, 62%)", "hsl(300, 52%, 62%)", "hsl(46, 92%, 62%)"];
  const parts = [boulder(0.36, "hsl(24, 34%, 52%)", 0, -0.02, 0, 0.45)];
  for (let branch = 0; branch < 9; branch++) {
    const [angle, away, high] = [branch * 2.4, 0.1 + (branch % 3) * 0.11, 0.26 + (branch % 4) * 0.09];
    const [x, z] = [Math.cos(angle) * away, Math.sin(angle) * away];
    parts.push(tinted(new CylinderGeometry(0.035, 0.06, high, 6), colors[branch % 4], x, 0.08 + high / 2, z), tinted(new IcosahedronGeometry(0.075, 0), colors[branch % 4], x, 0.1 + high, z));
  }
  return fuse(parts);
}

function ice(): BufferGeometry {
  const parts = [boulder(0.43, "hsl(198, 70%, 86%)", 0, 0.02, 0, 0.5)];
  for (const [x, z, size, high] of [[0.02, 0, 0.27, 1.5], [0.24, 0.12, 0.17, 1.2], [-0.22, -0.1, 0.19, 1.35], [-0.06, 0.26, 0.13, 1]]) parts.push(tinted(new OctahedronGeometry(size).scale(1, high * 1.4, 1), size > 0.2 ? "hsl(196, 80%, 93%)" : "hsl(202, 78%, 80%)", x, 0.24, z, [0.1, x * 7, 0.08]));
  return fuse(parts);
}

function lava(): BufferGeometry {
  return fuse([
    tinted(new ConeGeometry(0.46, 0.66, 8, 1, true), "hsl(350, 14%, 20%)", 0, 0.24, 0), boulder(0.22, "hsl(352, 12%, 26%)", 0.28, 0.04, 0.2), boulder(0.18, "hsl(350, 10%, 16%)", -0.3, 0.04, 0.16),
    tinted(new SphereGeometry(0.11, 8, 6), "hsl(36, 100%, 60%)", 0, 0.55, 0),
    ...[0.4, 2.3, 4.4].map((angle) => tinted(new BoxGeometry(0.045, 0.5, 0.05).rotateX(-0.6).translate(0, 0, 0.21).rotateY(angle), "hsl(16, 100%, 54%)", 0, 0.3, 0)),
  ]);
}

const ROCKS: Record<RockLook, () => BufferGeometry> = { stone, coral, ice, lava };
export const rockShape = (look: RockLook): BufferGeometry => ROCKS[look]();

/** An open chest full of gold that floats where it was found. */
export function chestShape(): BufferGeometry {
  const [wood, iron, gold] = ["hsl(24, 58%, 36%)", "hsl(44, 88%, 52%)", "hsl(48, 100%, 60%)"];
  const parts = [
    tinted(new BoxGeometry(0.58, 0.28, 0.4), wood, 0, 0.16, 0), tinted(new BoxGeometry(0.62, 0.06, 0.44), iron, 0, 0.29, 0),
    tinted(new BoxGeometry(0.58, 0.07, 0.36), wood, 0, 0.5, -0.27, [-1.1, 0, 0]), tinted(new BoxGeometry(0.1, 0.13, 0.04), iron, 0, 0.22, 0.21),
  ];
  for (let coin = 0; coin < 7; coin++) parts.push(tinted(new SphereGeometry(0.085, 7, 5), coin % 3 ? gold : "hsl(40, 100%, 72%)", -0.2 + (coin % 4) * 0.13, 0.33 + (coin % 2) * 0.04, coin < 4 ? 0.06 : -0.08));
  return fuse(parts);
}
