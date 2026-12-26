// What stands around the board: lawn, trees, houses, and the decorations of the season. Built in code from simple
// shapes; the many small things are instanced, so a whole neighbourhood costs a handful of draw calls.
import {
  BoxGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, type BufferGeometry, type Material,
} from "three";

import { SIDE } from "@/features/games/town/engine/town-board";
import { LOOKS, type TownLook, type TownSeason } from "@/features/games/town/engine/town-season";

/** Wooden rim around the squares, where the houses stand. */
export const RIM = 0.6;
/** The neighbourhood below was laid out around a board of 7 squares a side; town() scales it to the board there is. */
const EDGE = 3.5 + RIM;
const GROWN = (SIDE / 2 + RIM + 0.6) / (EDGE + 0.6);

export const lambert = (color: string | number | Color) => new MeshLambertMaterial({ color, flatShading: true });
export const tint = (color: string, toWhite: number) => new Color(color).lerp(new Color("#ffffff"), toWhite);
const shade = (color: string, by: number) => new Color(color).multiplyScalar(by);

export function part(geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  return mesh;
}

export function house(color: string, roofColor?: string) {
  const roof = part(new ConeGeometry(0.3, 0.2, 4), lambert(roofColor ?? shade(color, 0.6)), 0, 0.34);
  roof.rotation.y = Math.PI / 4;
  const group = new Group();
  group.add(part(new BoxGeometry(0.36, 0.24, 0.36), lambert(color), 0, 0.12), roof, part(new BoxGeometry(0.1, 0.14, 0.02), lambert("#fffaf0"), 0, 0.07, 0.185));
  return group;
}

/** What stands on a bought square: a stall, a classroom with an upper floor, then a tower with a flag. */
export function building(color: string, level: number) {
  if (level <= 1) return house(color);
  const group = new Group();
  const [width, height] = level === 2 ? [0.4, 0.44] : [0.42, 0.82];
  const roof = part(new ConeGeometry(width * 0.82, 0.22, 4), lambert(shade(color, 0.6)), 0, height + 0.11);
  roof.rotation.y = Math.PI / 4;
  group.add(part(new BoxGeometry(width, height, width), lambert(color), 0, height / 2), roof, part(new BoxGeometry(0.1, 0.14, 0.02), lambert("#fffaf0"), 0, 0.07, width / 2 + 0.005));
  for (let floor = 1; floor * 0.26 < height - 0.1; floor += 1) group.add(part(new BoxGeometry(width * 0.7, 0.09, 0.02), lambert("#3d6fa8"), 0, floor * 0.26 + 0.04, width / 2 + 0.005));
  if (level >= 3) group.add(part(new CylinderGeometry(0.012, 0.012, 0.3, 5), lambert("#c9ced6"), 0, height + 0.36), part(new BoxGeometry(0.14, 0.09, 0.012), lambert("#ffd95a"), 0.07, height + 0.46));
  return group;
}

/** A single tree, for the school yard. */
export function tree(x: number, z: number, size: number, look: TownLook) {
  const group = new Group();
  group.add(part(new CylinderGeometry(0.05, 0.07, 0.3, 6), lambert(look.trunk), 0, 0.15));
  if (look.round) group.add(part(new IcosahedronGeometry(0.3, 0), lambert(look.leaves[Math.round(Math.abs(x * 7)) % 2]), 0, 0.55));
  else group.add(part(new ConeGeometry(0.28, 0.45, 7), lambert(look.leaves[0]), 0, 0.48), part(new ConeGeometry(0.2, 0.36, 7), lambert(look.leaves[1]), 0, 0.76));
  group.position.set(x, 0, z);
  group.scale.setScalar(size);
  return group;
}

/** Numbers that look random and are the same on every computer, so the town is the same for everybody. */
function scatter(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

type Spot = { x: number; y: number; z: number; size: number; color?: string };

/** Many copies of one shape in a single draw call. */
/** In front of the board as the camera sees it, over the gate's corner: whatever stands there would hide squares. */
const inFront = ({ x, z }: { x: number; z: number }) => x > EDGE - 0.4 || z > EDGE - 0.4;

function copies(geometry: BufferGeometry, color: string, all: readonly Spot[]) {
  const spots = all.filter((spot) => !inFront(spot));
  const mesh = new InstancedMesh(geometry, lambert(color), spots.length);
  const place = new Matrix4();
  spots.forEach(({ x, y, z, size, color: own }, index) => {
    mesh.setMatrixAt(index, place.makeScale(size, size, size).setPosition(x, y, z));
    if (own) mesh.setColorAt(index, new Color(own));
  });
  return mesh;
}

/** Beside the board on the paving, where the season's lamps stand: the corners are out of the camera's sight. */
const POSTS = [[-1, -2.7], [1, -2.7], [-1, 1.1], [1, 1.1]].map(([side, z]) => [side * (EDGE + 0.32), z] as const);

/** Christmas: a tall decorated tree with presents, a snowman, and candy-striped lamps at the corners. */
function noel(ground: number) {
  const group = new Group();
  const big = new Group();
  const green = lambert("#2f7d54");
  big.add(part(new CylinderGeometry(0.12, 0.16, 0.5, 6), lambert("#6b4a30"), 0, 0.25));
  [[0.95, 0.9, 0.8], [0.75, 0.8, 1.35], [0.52, 0.7, 1.85]].forEach(([radius, height, y]) => big.add(part(new ConeGeometry(radius, height, 8), green, 0, y)));
  big.add(part(new IcosahedronGeometry(0.16, 0), new MeshBasicMaterial({ color: "#ffd95a" }), 0, 2.32));
  const colors = LOOKS.noel.dots;
  const baubles = Array.from({ length: 18 }, (_, index) => {
    const [level, angle] = [index % 3, index * 2.4];
    const radius = [0.72, 0.55, 0.36][level];
    return { x: Math.cos(angle) * radius, y: [0.62, 1.15, 1.68][level], z: Math.sin(angle) * radius, size: 1, color: colors[index % colors.length] };
  });
  big.add(copies(new IcosahedronGeometry(0.075, 0), "#ffffff", baubles));
  [[0.9, 0.5, "#e2504c"], [-0.7, 0.85, "#2f7de1"], [0.25, 1.1, "#f2b632"], [-1.0, -0.2, "#2fa866"]].forEach(([x, z, color], index) => {
    const size = 0.3 + (index % 2) * 0.08;
    big.add(part(new BoxGeometry(size, size * 0.8, size), lambert(color as string), x as number, size * 0.4, z as number), part(new BoxGeometry(size * 1.02, size * 0.82, size * 0.22), lambert("#fffaf0"), x as number, size * 0.4, z as number));
  });
  big.position.set(-5.85, ground, -0.5);
  big.scale.setScalar(0.82);

  const snowman = new Group();
  const snow = lambert("#ffffff");
  const coal = lambert("#2b2b33");
  const nose = part(new ConeGeometry(0.035, 0.16, 6), lambert("#f08a24"), 0, 0.86, 0.17);
  nose.rotation.x = Math.PI / 2;
  snowman.add(
    part(new IcosahedronGeometry(0.34, 1), snow, 0, 0.3), part(new IcosahedronGeometry(0.25, 1), snow, 0, 0.66), part(new IcosahedronGeometry(0.17, 1), snow, 0, 0.87), nose,
    part(new IcosahedronGeometry(0.025, 0), coal, -0.06, 0.92, 0.15), part(new IcosahedronGeometry(0.025, 0), coal, 0.06, 0.92, 0.15),
    part(new CylinderGeometry(0.19, 0.19, 0.02, 10), coal, 0, 1.01), part(new CylinderGeometry(0.12, 0.12, 0.18, 10), coal, 0, 1.1),
    part(new CylinderGeometry(0.2, 0.2, 0.06, 10), lambert("#e2504c"), 0, 0.76),
  );
  snowman.position.set(5.75, ground, -0.1);
  snowman.scale.setScalar(1.2);
  snowman.rotation.y = -0.5;

  for (const [x, z] of POSTS) {
    for (let band = 0; band < 6; band += 1) group.add(part(new CylinderGeometry(0.045, 0.045, 0.2, 6), lambert(band % 2 ? "#e2504c" : "#ffffff"), x, ground + 0.14 + band * 0.2, z));
    group.add(part(new IcosahedronGeometry(0.16, 1), new MeshBasicMaterial({ color: "#fff1b8" }), x, ground + 1.42, z));
  }
  group.add(big, snowman);
  return group;
}

/** Tết: red lanterns on the corner poles, pots of kumquat by the paving, and a banner pole with a lucky flag. */
function tet(ground: number) {
  const group = new Group();
  const red = lambert("#d83a2e");
  const gold = lambert("#f2b632");
  for (const [x, z] of POSTS) {
    group.add(
      part(new CylinderGeometry(0.04, 0.05, 1.5, 6), lambert("#7a4a2b"), x, ground + 0.75, z),
      part(new IcosahedronGeometry(0.22, 1), red, x, ground + 1.55, z),
      part(new CylinderGeometry(0.09, 0.09, 0.05, 8), gold, x, ground + 1.77, z),
      part(new CylinderGeometry(0.09, 0.09, 0.05, 8), gold, x, ground + 1.33, z),
      part(new CylinderGeometry(0.015, 0.015, 0.22, 4), gold, x, ground + 1.2, z),
    );
  }
  // Kumquat trees in pots: a green ball with orange fruit.
  const fruit: Spot[] = [];
  [[-5.7, 1.9], [-5.7, -1.2], [5.7, -1.4], [5.7, 2.4], [-6.9, 3.6], [7.2, 0.6]].forEach(([x, z], pot) => {
    group.add(part(new CylinderGeometry(0.26, 0.2, 0.34, 8), lambert("#b5553c"), x, ground + 0.17, z), part(new IcosahedronGeometry(0.5, 1), lambert("#3f9b57"), x, ground + 0.86, z));
    for (let index = 0; index < 14; index += 1) {
      const [angle, lift] = [index * 2.4 + pot, -0.25 + (index % 5) * 0.14];
      const radius = Math.sqrt(Math.max(0.02, 0.25 - lift * lift)) * 1.02;
      fruit.push({ x: x + Math.cos(angle) * radius, y: ground + 0.86 + lift, z: z + Math.sin(angle) * radius, size: 1 });
    }
  });
  group.add(copies(new IcosahedronGeometry(0.07, 0), "#ff9a2e", fruit));
  return group;
}

/** The rest of the year: a fountain on one side of the board, a flower bed and a bench on the other. */
function garden(ground: number) {
  const group = new Group();
  const stone = lambert("#cfd3da");
  const water = part(new CircleGeometry(0.52, 14), lambert("#5cb8e6"), -5.75, ground + 0.2, -0.3);
  water.rotation.x = -Math.PI / 2;
  group.add(
    part(new CylinderGeometry(0.62, 0.68, 0.18, 14), stone, -5.75, ground + 0.09, -0.3), water,
    part(new CylinderGeometry(0.07, 0.1, 0.5, 8), stone, -5.75, ground + 0.34, -0.3), part(new IcosahedronGeometry(0.13, 0), lambert("#bfe6fa"), -5.75, ground + 0.64, -0.3),
    part(new BoxGeometry(0.9, 0.12, 1.5), lambert("#8a6243"), 5.75, ground + 0.06, -0.5),
    part(new BoxGeometry(0.2, 0.06, 0.8), lambert("#b5814f"), 5.6, ground + 0.24, 0.95), part(new BoxGeometry(0.05, 0.3, 0.8), lambert("#b5814f"), 5.72, ground + 0.36, 0.95),
  );
  const petals = LOOKS.garden.dots;
  const bed = Array.from({ length: 24 }, (_, index) => ({ x: 5.45 + (index % 4) * 0.2, y: ground + 0.17, z: -1.1 + Math.floor(index / 4) * 0.24, size: 1, color: petals[(index * 3) % petals.length] }));
  group.add(copies(new IcosahedronGeometry(0.09, 0), "#ffffff", bed));
  return group;
}

/** The neighbourhood around the board: lawn, a paved square, trees, bushes, flowers, a pond, a few houses, the season. */
export function town(level: number, season: TownSeason) {
  const ground = level / GROWN;
  const look = LOOKS[season];
  const group = new Group();
  const random = scatter(2026);
  /** A place on the lawn, clear of the paved square around the board. */
  const spot = (near: number, far: number) => {
    for (;;) {
      const [x, z] = [(random() * 2 - 1) * far, (random() * 2 - 1) * far * 0.8];
      // Not on the paving, and not where the season's big pieces stand beside the board.
      if (Math.max(Math.abs(x), Math.abs(z)) > near && !(Math.abs(x) < 6.8 && Math.abs(z) < 1.8)) return { x, z };
    }
  };

  const lawn = part(new CircleGeometry(40, 40), lambert(look.lawn), 0, ground);
  lawn.rotation.x = -Math.PI / 2;
  const square = part(new BoxGeometry((EDGE + 0.6) * 2, 0.04, (EDGE + 0.6) * 2), lambert(look.paving), 0, ground + 0.02);
  const shadow = part(new PlaneGeometry((EDGE + 0.25) * 2, (EDGE + 0.25) * 2), new MeshBasicMaterial({ color: "#3b2a1a", transparent: true, opacity: 0.2, depthWrite: false }), 0.06, ground + 0.045, 0.12);
  shadow.rotation.x = -Math.PI / 2;
  const pond = part(new CircleGeometry(1.1, 20), lambert(look.pond), -6.6, ground + 0.012, 4.2);
  pond.rotation.x = -Math.PI / 2;
  pond.scale.set(1.25, 1, 1);
  const shore = part(new CircleGeometry(1.25, 20), lambert(look.shore), -6.6, ground + 0.006, 4.2);
  shore.rotation.x = -Math.PI / 2;
  shore.scale.set(1.25, 1, 1);
  group.add(lawn, square, shadow, shore, pond);

  // Darker patches so the lawn is not one flat colour.
  const patches = Array.from({ length: 16 }, () => ({ ...spot(EDGE + 1.6, 15), y: ground + 0.004, size: 0.8 + random() * 1.6 }));
  group.add(copies(new CircleGeometry(1, 10).rotateX(-Math.PI / 2), look.patch, patches));

  // A row along each side of the board, where the camera always looks, then the rest scattered.
  const street = [-3.5, -2.3, 2.4, 3.6].flatMap((z, index) => [-1, 1].map((side) => ({ x: side * (5.55 + (index % 2) * 0.35), z, size: 0.75 + (index % 3) * 0.12 })));
  const trees = [...street, ...Array.from({ length: 46 }, () => ({ ...spot(EDGE + 1.1, 12), size: 0.9 + random() * 0.8 }))];
  group.add(copies(new CylinderGeometry(0.07, 0.1, 0.4, 6), look.trunk, trees.map((one) => ({ ...one, y: ground + 0.2 * one.size }))));
  if (look.round) {
    group.add(copies(new IcosahedronGeometry(0.5, 0), "#ffffff", trees.map((one, index) => ({ ...one, y: ground + 0.8 * one.size, color: look.leaves[index % 3 === 0 ? 1 : 0] }))));
  } else {
    group.add(
      copies(new ConeGeometry(0.42, 0.7, 7), look.leaves[0], trees.map((one) => ({ ...one, y: ground + 0.7 * one.size }))),
      copies(new ConeGeometry(0.3, 0.55, 7), look.leaves[1], trees.map((one) => ({ ...one, y: ground + 1.12 * one.size }))),
    );
  }
  const bushes = Array.from({ length: 30 }, () => ({ ...spot(EDGE + 1.2, 13), y: ground + 0.14, size: 0.6 + random() * 0.7 }));
  group.add(copies(new IcosahedronGeometry(0.3, 0), look.bush, bushes));
  const rocks = Array.from({ length: 12 }, () => ({ ...spot(EDGE + 1.2, 13), y: ground + 0.06, size: 0.4 + random() * 0.6 }));
  group.add(copies(new IcosahedronGeometry(0.25, 0), look.rock, rocks));
  const dots = Array.from({ length: 70 }, () => ({ ...spot(EDGE + 1.1, 12), y: ground + 0.05, size: 0.5 + random() * 0.5, color: look.dots[Math.floor(random() * look.dots.length)] }));
  group.add(copies(new IcosahedronGeometry(0.1, 0), "#ffffff", dots));

  // A few houses of the street the game is named after, on both sides.
  const walls = ["#f6c4a0", "#a9d4f5", "#f7e3a1", "#c9e7b5", "#f5b5c8", "#d5c4f2"];
  [[-6.6, -3.6], [-8.2, -1.6], [6.7, -3.3], [8.0, -1.2], [7.4, 2.4], [-7.2, 2.2], [-2.6, -6.6], [2.4, -6.8]].forEach(([x, z], index) => {
    const home = house(walls[index % walls.length], look.roof);
    home.position.set(x, ground, z);
    home.scale.setScalar(2.3 + (index % 3) * 0.35);
    home.rotation.y = (x < 0 ? 1 : -1) * 0.5;
    group.add(home);
  });
  if (season === "garden") group.add(garden(ground));
  if (season === "noel") group.add(noel(ground));
  if (season === "tet") group.add(tet(ground));
  // The same for the single pieces: a house, a lamp post, the season's big tree.
  const clear = (parent: Group) => {
    for (const child of [...parent.children]) {
      if (child instanceof Group && child.position.lengthSq() === 0) clear(child);
      else if (!(child instanceof InstancedMesh) && inFront(child.position)) parent.remove(child);
    }
  };
  clear(group);
  group.scale.setScalar(GROWN);
  return group;
}
