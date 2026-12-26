// The four ships of a fleet, built from simple shapes in code: no model files to load, one draw call a ship.
// A ship lies along x with the bow at +x, one unit a square, and floats with its waterline at y = 0.
import { BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, SphereGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Paint = string | ((at: Vector3) => string);
/** Turn about x, y, z in radians. */
type Turn = readonly [number, number, number];

const HULL = "hsl(208, 20%, 58%)";
const HULL_DARK = "hsl(212, 24%, 40%)";
const HULL_PALE = "hsl(205, 18%, 72%)";
const UNDER = "hsl(8, 66%, 40%)";
const DECK = "hsl(210, 11%, 45%)";
const PLANKS = "hsl(33, 34%, 58%)";
const HOUSE = "hsl(206, 18%, 78%)";
const STEEL = "hsl(208, 13%, 56%)";
const DARK = "hsl(216, 26%, 20%)";
const GLASS = "hsl(196, 88%, 66%)";
const ORANGE = "hsl(24, 95%, 55%)";
const WHITE = "hsl(0, 0%, 95%)";
const YELLOW = "hsl(46, 95%, 58%)";

/** A part of a merged shape: its colour goes into the vertices, a little darker below, as if the light came from the sky. */
export function tinted(shape: BufferGeometry, paint: Paint, x = 0, y = 0, z = 0, turn?: Turn): BufferGeometry {
  const geometry = shape.index ? shape.toNonIndexed() : shape;
  if (geometry !== shape) shape.dispose();
  if (turn) geometry.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]);
  geometry.translate(x, y, z);
  const [position, normal] = [geometry.getAttribute("position"), geometry.getAttribute("normal")];
  const colors = new Float32Array(position.count * 3);
  const [middle, color] = [new Vector3(), new Color()];
  for (let index = 0; index < position.count; index++) {
    // One colour a triangle, so a pattern keeps hard edges.
    if (index % 3 === 0) {
      middle.set(0, 0, 0);
      for (let corner = 0; corner < 3; corner++) middle.add(new Vector3().fromBufferAttribute(position, index + corner));
      color.set(typeof paint === "string" ? paint : paint(middle.divideScalar(3)));
    }
    const light = 0.86 + 0.14 * normal.getY(index);
    colors.set([color.r * light, color.g * light, color.b * light], index * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.deleteAttribute("uv");
  return geometry;
}

export function fuse(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}

const box = (length: number, height: number, width: number, paint: Paint, x: number, y: number, z = 0, turn?: Turn) => tinted(new BoxGeometry(length, height, width), paint, x, y + height / 2, z, turn);
const tube = (top: number, bottom: number, height: number, paint: Paint, x: number, y: number, z = 0, sides = 10) => tinted(new CylinderGeometry(top, bottom, height, sides), paint, x, y + height / 2, z);
/** Lies along x. */
const rod = (radius: number, length: number, paint: Paint, x: number, y: number, z = 0) => tinted(new CylinderGeometry(radius, radius, length, 6), paint, x, y, z, [0, 0, Math.PI / 2]);

/** A house whose walls lean in: `lean` is how much shorter and narrower the roof is. */
function house(length: number, height: number, width: number, lean: number, paint: Paint, x: number, y: number, z = 0): BufferGeometry {
  const shape = new BoxGeometry(length, height, width);
  const position = shape.getAttribute("position");
  for (let index = 0; index < position.count; index++) {
    if (position.getY(index) > 0) position.setXYZ(index, position.getX(index) * (1 - lean / length), position.getY(index), position.getZ(index) * (1 - lean / width));
  }
  shape.computeVertexNormals();
  return tinted(shape, paint, x, y + height / 2, z);
}

type HullShape = { length: number; width: number; height: number; /** Where the bow starts to narrow, 0..1 from the stern. */ shoulder: number; /** Width of the stern against the middle. */ stern: number; /** How far the bow rises above the deck. */ sheer: number; flare?: number; deck: Paint; paint?: Paint };

const camouflage: Paint = ({ x, y, z }) => {
  if (y < 0.03) return UNDER;
  // Slanted bands of three greys: a pattern of our own, the same on both sides.
  const band = Math.sin(x * 2.3 + y * 5 + Math.abs(z)) + Math.sin(x * 5.1 - y * 7) * 0.5;
  return band > 0.62 ? HULL_DARK : band < -0.7 ? HULL_PALE : HULL;
};

/** A hull drawn through ribs from stern to bow, closed by a deck. */
function hull({ length, width, height, shoulder, stern, sheer, flare = 0.82, deck, paint = camouflage }: HullShape): BufferGeometry[] {
  const RIBS = 30;
  const LEVELS = [-0.12, 0.03, 0.1, 1];
  const side: number[] = [];
  const top: number[] = [];
  const rib = (index: number) => {
    const at = index / RIBS;
    const bow = Math.max(0, (at - shoulder) / (1 - shoulder));
    const half = (width / 2) * (at < 0.25 ? stern + (1 - stern) * Math.sin((at / 0.25) * (Math.PI / 2)) : Math.sqrt(Math.max(0, 1 - bow ** 2.1)));
    const rise = height + sheer * bow ** 2;
    return LEVELS.map((level, step) => {
      const y = level === 1 ? rise : Math.min(level, rise * 0.6);
      const narrow = [0.5, flare * 0.94, flare, 1][step];
      // The stem rakes forward from the keel to the deck.
      const x = (at - 0.5) * length - bow ** 3 * (rise - y) * 0.5;
      return [x, y, half * narrow] as const;
    });
  };
  const quad = (into: number[], a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[]) => into.push(...a, ...b, ...c, ...a, ...c, ...d);
  const mirror = ([x, y, z]: readonly number[]) => [x, y, -z];
  for (let index = 0; index < RIBS; index++) {
    const [back, front] = [rib(index), rib(index + 1)];
    for (let step = 0; step < LEVELS.length - 1; step++) {
      quad(side, back[step], front[step], front[step + 1], back[step + 1]);
      quad(side, ...([back[step + 1], front[step + 1], front[step], back[step]].map(mirror) as [number[], number[], number[], number[]]));
    }
    const [a, b] = [back[LEVELS.length - 1], front[LEVELS.length - 1]];
    quad(top, a, b, mirror(b), mirror(a));
  }
  const end = rib(0);
  for (let step = 0; step < LEVELS.length - 1; step++) quad(side, mirror(end[step]), end[step], end[step + 1], mirror(end[step + 1]));
  return [[side, paint] as const, [top, deck] as const].map(([points, look]) => {
    const shape = new BufferGeometry();
    shape.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
    shape.computeVertexNormals();
    return tinted(shape, look);
  });
}

/** A gun house with its barrels; `aft` turns it to the stern. */
function turret(x: number, y: number, size: number, barrels: number, aft = false): BufferGeometry[] {
  const way = aft ? -1 : 1;
  const parts = [tube(size * 0.52, size * 0.56, size * 0.16, HULL_DARK, x, y, 0, 12), house(size, size * 0.42, size * 0.92, size * 0.3, HULL, x - way * size * 0.06, y + size * 0.14)];
  for (let index = 0; index < barrels; index++) {
    const z = (index - (barrels - 1) / 2) * size * 0.27;
    parts.push(rod(size * 0.06, size * 1.05, STEEL, x + way * size * 0.85, y + size * 0.36, z), rod(size * 0.085, size * 0.16, DARK, x + way * size * 1.36, y + size * 0.36, z));
  }
  return parts;
}

function mast(x: number, y: number, height: number, z = 0): BufferGeometry[] {
  return [
    tube(0.012, 0.022, height, DARK, x, y, z, 5),
    tinted(new CylinderGeometry(0.009, 0.009, height * 0.62, 5), DARK, x, y + height * 0.66, z, [Math.PI / 2, 0, 0]),
    tinted(new CylinderGeometry(0.009, 0.009, height * 0.4, 5), DARK, x, y + height * 0.84, z, [Math.PI / 2, 0, 0]),
    tinted(new SphereGeometry(0.024, 6, 5), ORANGE, x, y + height, z),
  ];
}

const dish = (x: number, y: number, z = 0) => [box(0.03, 0.07, 0.24, WHITE, x, y, z), tube(0.02, 0.02, 0.05, DARK, x, y - 0.05, z, 6)];

/** A jet parked on deck, nose to the bow. */
function jet(x: number, y: number, z: number, turn = 0.35): BufferGeometry {
  const plane = fuse([
    tinted(new ConeGeometry(0.036, 0.3, 6), WHITE, 0.02, 0.04, 0, [0, 0, -Math.PI / 2]),
    tinted(new ConeGeometry(0.13, 0.16, 3), HULL_PALE, -0.03, 0.035, 0, [0, Math.PI / 6, 0]).scale(1, 0.16, 1).translate(0, 0.03, 0),
    box(0.06, 0.06, 0.012, ORANGE, -0.11, 0.045, 0.035),
    box(0.06, 0.06, 0.012, ORANGE, -0.11, 0.045, -0.035),
  ]);
  plane.rotateY(turn).translate(x, y, z);
  return plane;
}

function carrier(): BufferGeometry {
  const deck = 0.34;
  const parts = [...hull({ length: 4.62, width: 0.56, height: 0.29, shoulder: 0.66, stern: 0.86, sheer: 0.02, flare: 0.72, deck: DECK })];
  // The front of the deck narrows towards the bow.
  const bow = new BoxGeometry(0.42, 0.05, 0.74);
  const corners = bow.getAttribute("position");
  for (let index = 0; index < corners.count; index++) if (corners.getX(index) > 0) corners.setZ(index, corners.getZ(index) * 0.5);
  bow.computeVertexNormals();
  // The flight deck hangs over the hull, wider on one side for the slanted runway.
  parts.push(box(4.3, 0.05, 0.74, DECK, -0.12, 0.29), box(2.6, 0.045, 0.14, DECK, -0.5, 0.292, -0.41), tinted(bow, DECK, 2.24, 0.315));
  for (let dash = 0; dash < 11; dash++) parts.push(box(0.2, 0.004, 0.026, WHITE, -1.95 + dash * 0.36, deck, -0.12 + dash * 0.012));
  parts.push(box(4.1, 0.004, 0.016, YELLOW, -0.1, deck, 0.12), box(3.2, 0.004, 0.016, WHITE, -0.5, deck, -0.33));
  parts.push(box(0.34, 0.006, 0.28, STEEL, 1.1, deck, 0.22), box(0.34, 0.006, 0.28, STEEL, -1.05, deck, 0.22));
  // The island: a stepped tower on the edge of the deck.
  parts.push(house(0.72, 0.2, 0.2, 0.05, HOUSE, 0.16, deck, 0.27), house(0.52, 0.16, 0.18, 0.05, HOUSE, 0.2, deck + 0.2, 0.27), box(0.44, 0.05, 0.19, GLASS, 0.22, deck + 0.25, 0.27), house(0.3, 0.12, 0.14, 0.05, HULL, 0.12, deck + 0.36, 0.27), box(0.16, 0.12, 0.13, DARK, -0.1, deck + 0.34, 0.27));
  parts.push(...mast(0.12, deck + 0.46, 0.34, 0.27), ...dish(0.32, deck + 0.41, 0.27), tinted(new SphereGeometry(0.06, 9, 7), WHITE, -0.02, deck + 0.52, 0.27));
  parts.push(jet(1.75, deck, 0.1, 0.1), jet(1.3, deck, -0.16, 0.1), jet(-0.62, deck, 0.24), jet(-1.45, deck, 0.24), jet(-1.75, deck, 0.24), jet(-1.9, deck, -0.2, 0.1));
  return fuse(parts);
}

function battleship(): BufferGeometry {
  const deck = 0.24;
  const parts = [...hull({ length: 3.7, width: 0.66, height: deck, shoulder: 0.5, stern: 0.55, sheer: 0.09, deck: ({ x }) => (x > 1.25 || x < -1.5 ? DECK : PLANKS) })];
  parts.push(...turret(1.02, deck, 0.36, 3), ...turret(0.56, deck + 0.13, 0.34, 3), tube(0.17, 0.2, 0.13, HULL_DARK, 0.56, deck, 0, 12), ...turret(-1.18, deck, 0.36, 3, true));
  // The tower: every floor smaller than the one below.
  parts.push(house(1.3, 0.14, 0.44, 0.08, HOUSE, -0.3, deck), house(0.52, 0.17, 0.34, 0.08, HULL_PALE, 0.02, deck + 0.14), box(0.42, 0.05, 0.31, GLASS, 0.06, deck + 0.26), house(0.36, 0.16, 0.26, 0.08, HOUSE, 0.0, deck + 0.31), house(0.24, 0.13, 0.2, 0.05, HULL, -0.02, deck + 0.47), box(0.2, 0.035, 0.23, DARK, 0.0, deck + 0.53));
  parts.push(...mast(-0.04, deck + 0.6, 0.36), ...dish(0.05, deck + 0.64));
  for (const x of [-0.42, -0.72]) parts.push(tinted(new CylinderGeometry(0.085, 0.105, 0.28, 12), HULL, x, deck + 0.27, 0, [0, 0, 0.12]), tinted(new CylinderGeometry(0.088, 0.09, 0.06, 12), ORANGE, x - 0.016, deck + 0.38, 0, [0, 0, 0.12]), tinted(new CylinderGeometry(0.08, 0.088, 0.03, 12), DARK, x - 0.022, deck + 0.42, 0, [0, 0, 0.12]));
  for (const z of [-0.25, 0.25]) for (const x of [0.12, -0.22, -0.56]) parts.push(tube(0.05, 0.06, 0.07, HULL_DARK, x, deck, z, 8), rod(0.012, 0.16, STEEL, x + 0.1, deck + 0.05, z));
  for (const z of [-0.2, 0.2]) parts.push(tinted(new CapsuleGeometry(0.032, 0.14, 3, 6), ORANGE, -0.88, deck + 0.13, z, [0, 0, Math.PI / 2]));
  return fuse(parts);
}

function destroyer(): BufferGeometry {
  const deck = 0.21;
  const parts = [...hull({ length: 2.72, width: 0.52, height: deck, shoulder: 0.45, stern: 0.82, sheer: 0.11, flare: 0.76, deck: DECK })];
  parts.push(house(0.95, 0.2, 0.44, 0.16, HOUSE, 0.08, deck), house(0.44, 0.17, 0.34, 0.14, HULL_PALE, 0.26, deck + 0.2), box(0.34, 0.045, 0.29, GLASS, 0.29, deck + 0.29), house(0.2, 0.24, 0.18, 0.12, HULL, 0.16, deck + 0.37));
  parts.push(...mast(0.16, deck + 0.6, 0.24), tinted(new SphereGeometry(0.07, 10, 8), WHITE, -0.22, deck + 0.29, 0), tube(0.05, 0.06, 0.06, STEEL, -0.22, deck + 0.19));
  parts.push(house(0.3, 0.17, 0.24, 0.08, HULL, -0.44, deck), box(0.18, 0.04, 0.16, ORANGE, -0.44, deck + 0.17), box(0.14, 0.02, 0.12, DARK, -0.44, deck + 0.21));
  parts.push(...turret(0.93, deck + 0.02, 0.23, 1));
  for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) parts.push(box(0.05, 0.012, 0.05, WHITE, 0.64 + row * 0.07, deck + 0.01, (col - 1) * 0.075));
  // Landing pad for a helicopter: a ring and an H.
  parts.push(tinted(new CylinderGeometry(0.17, 0.17, 0.008, 20), WHITE, -0.98, deck + 0.006, 0), tinted(new CylinderGeometry(0.145, 0.145, 0.01, 20), DECK, -0.98, deck + 0.008, 0));
  for (const z of [-0.045, 0.045]) parts.push(box(0.15, 0.004, 0.022, WHITE, -0.98, deck + 0.013, z));
  parts.push(box(0.022, 0.004, 0.09, WHITE, -0.98, deck + 0.013));
  return fuse(parts);
}

function submarine(): BufferGeometry {
  const skin: Paint = ({ x, y }) => (y < 0.0 ? UNDER : Math.abs(x - 0.52) < 0.045 ? ORANGE : HULL_DARK);
  const body = new CapsuleGeometry(0.2, 1.34, 8, 18, 22);
  body.rotateZ(Math.PI / 2);
  const parts = [tinted(body, skin, 0, 0.05), box(1.1, 0.025, 0.13, DECK, -0.05, 0.235)];
  parts.push(house(0.4, 0.24, 0.15, 0.07, HULL, 0.12, 0.23), box(0.1, 0.05, 0.13, GLASS, 0.25, 0.37), box(0.12, 0.025, 0.44, HULL, 0.14, 0.36));
  parts.push(tube(0.014, 0.014, 0.22, DARK, 0.08, 0.46, 0.02, 6), rod(0.014, 0.07, DARK, 0.1, 0.68, 0.02), tube(0.011, 0.011, 0.15, STEEL, 0.0, 0.46, -0.02, 6), tinted(new SphereGeometry(0.02, 6, 5), ORANGE, 0, 0.62, -0.02));
  parts.push(house(0.18, 0.2, 0.04, 0.05, HULL, -0.76, 0.12), box(0.14, 0.03, 0.5, HULL, -0.76, 0.07));
  return fuse(parts);
}

const SHAPES: Record<number, () => BufferGeometry> = { 5: carrier, 4: battleship, 3: destroyer, 2: submarine };

/** The ship `size` squares long; a little fuller than drawn above, so it reads well from far away. */
export const shipShape = (size: number): BufferGeometry => (SHAPES[size] ?? submarine)().scale(1, 1.15, 1.24);
