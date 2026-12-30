// Where things stand on the picture of the board. The board is a photo rendered in Blender (public/games/town/board-*.webp);
// pieces and houses are drawn over it, so they must be seen by the very camera that took it. Numbers only, no drawing.
// World: x to the right, y up, z towards the players; one square is one unit and the middle of the yard is the origin.
import { SIDE, TILE_COUNT, tileCell } from "@/features/games/town/engine/town-board";

export type Point = { x: number; y: number; z: number };
/** What the screens over the board cover, in px from each edge. */
export type Insets = { left: number; top: number; right: number; bottom: number };

/** The camera of scene.py: 51 degrees down, 24.5 away from a point just before the middle. */
const PITCH = (51 * Math.PI) / 180;
const [SIN, COS] = [Math.sin(PITCH), Math.cos(PITCH)];
export const EYE: Point = { x: 0, y: 24.5 * SIN, z: 0.45 + 24.5 * COS };
export const LOOK: Point = { x: 0, y: 0, z: 0.45 };
/** Half the photo's width and height at one unit from the camera: a 40 mm lens on a 36 mm frame, 16:10. */
export const PHOTO = { x: 18 / 40, y: (18 / 40) * (10 / 16) } as const;

/** Top of a square, and of the grass the houses stand on. */
export const TILE_TOP = 0.13;
export const YARD_TOP = 0.17;

/** A point as the camera sees it: right and up at one unit from the camera, and how far away it is. */
export function see({ x, y, z }: Point) {
  const [dy, dz] = [y - EYE.y, z - EYE.z];
  const depth = -dy * SIN - dz * COS;
  return { x: x / depth, y: (dy * COS - dz * SIN) / depth, depth };
}

/** Px per unit of `see`, and the px where its zero is. */
export type Frame = { scale: number; x0: number; y0: number };

/** The squares and a little of the rim: the wooden frame may leave the screen, so the names are as large as they can be. */
const EDGE = 5.66;
const REACH = [{ x: EDGE, y: 0.1, z: EDGE }, { x: EDGE, y: 0, z: -EDGE }, { x: 0, y: 1.5, z: -5 }].map(see);
const HALF_WIDTH = Math.max(...REACH.map(({ x }) => x));
const [BOTTOM, TOP] = [Math.min(...REACH.map(({ y }) => y)), Math.max(...REACH.map(({ y }) => y))];

/** All squares, as large as fits in what the screens leave free. */
export function frameBoard(width: number, height: number, insets: Insets): Frame {
  const [free, tall] = [Math.max(80, width - insets.left - insets.right), Math.max(80, height - insets.top - insets.bottom)];
  const scale = Math.min(free / (2 * HALF_WIDTH), tall / (TOP - BOTTOM));
  return { scale, x0: insets.left + free / 2, y0: insets.top + tall / 2 + ((TOP + BOTTOM) / 2) * scale };
}

export function project(point: Point, { scale, x0, y0 }: Frame) {
  const { x, y, depth } = see(point);
  return { x: x0 + x * scale, y: y0 - y * scale, size: scale / depth };
}

/** Middle of a square. */
export function tileSpot(tile: number): Point {
  const { col, row } = tileCell(tile);
  return { x: col + 0.5 - SIDE / 2, y: TILE_TOP, z: row + 0.5 - SIDE / 2 };
}

/** Where the building of a square stands: on the grass beside it, so it hides neither the name nor a piece. */
export function houseSpot(tile: number): Point {
  const { x, z } = tileSpot(tile);
  const [dx, dz] = [[0, -1.08], [1.08, 0], [0, 1.08], [-1.08, 0]][Math.floor(tile / (SIDE - 1)) % 4];
  return { x: x + dx, y: YARD_TOP, z: z + dz };
}

/** Where the `index`-th of `count` pieces on a square stands. */
export function pieceSpot(tile: number, index: number, count: number): Point {
  const spot = tileSpot(tile);
  if (count < 2) return { ...spot, z: spot.z + 0.08 };
  const back = count > 2 && index >= 2;
  const inRow = count > 2 ? (back ? count - 2 : 2) : count;
  const place = back ? index - 2 : index;
  return { ...spot, x: spot.x + (place - (inRow - 1) / 2) * 0.5, z: spot.z + (count > 2 ? (back ? -0.24 : 0.24) : 0.1) };
}

/** Longer moves are no walk: a call to detention, the bus. The piece flies there. */
export const FAR = 15;
/** The squares a piece walks over to get from one square to another, always forwards; empty when it flies. */
export function stepsBetween(from: number, to: number): number[] {
  const steps = (to - from + TILE_COUNT) % TILE_COUNT;
  return steps > FAR ? [] : Array.from({ length: steps }, (_, index) => (from + index + 1) % TILE_COUNT);
}
