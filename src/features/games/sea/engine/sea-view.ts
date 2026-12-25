// What the server tells a player of their group in Hải Chiến Tri Thức, and the small sums both boards read from it.
// The server keeps every fleet: of the target a player only ever gets the squares shot and the ships already sunk.

export const SIDE = 8;
export const CELLS = SIDE * SIDE;
export const MISS = 1;
export const HIT = 2;
/** Ship parts in a fleet: 4 + 3 + 2 + 2. */
export const FLEET_CELLS = 11;
export const FLEET_SHIPS = 4;

export type SeaPhase = "" | "ASK" | "FIRE" | "SHOW";

export type SeaView = {
  table: number;
  turn: number;
  phase: SeaPhase;
  /** On the game clock: server time minus the room's `clockZero`. */
  deadline: number;
  score: number;
  streak: number;
  /** This turn's answer; null until it came. */
  right: boolean | null;
  shells: number;
  mine: { no: number; ships: number[][]; shot: number[] };
  /** `name` is empty for the fleet of the server, which a player alone shoots at. */
  target: { name: string; online: boolean; answered: boolean; no: number; shot: number[]; sunk: number[][] };
  /** Who shoots at this player; empty when nobody does. */
  hunter: string;
};

/** One sea as a board draws it: `ships` are the player's own, or the sunk ones of the target. `no` counts the fleets. */
export type SeaBoard = { no: number; shot: readonly number[]; ships: readonly (readonly number[])[] };
export type Shot = { cell: number; hit: boolean };

const COLUMNS = "ABCDEFGH";

/** "C5": column letter, then row from 1. */
export const cellName = (cell: number) => `${COLUMNS[cell % SIDE]}${Math.floor(cell / SIDE) + 1}`;

export const boardsOf = (view: SeaView): { mine: SeaBoard; target: SeaBoard } => ({
  mine: view.mine,
  target: { no: view.target.no, shot: view.target.shot, ships: view.target.sunk },
});

/** Shots that landed since `before`. A board seen for the first time, or a new fleet, has none: nothing is replayed. */
export function newShots(before: SeaBoard | null, now: SeaBoard): Shot[] {
  if (!before || before.no !== now.no) return [];
  return now.shot.flatMap((mark, cell) => (mark !== 0 && before.shot[cell] === 0 ? [{ cell, hit: mark === HIT }] : []));
}

export const isSunk = (board: SeaBoard, ship: readonly number[]) => ship.every((cell) => board.shot[cell] === HIT);

/** Ships of the board that went down since `before`. */
export function newlySunk(before: SeaBoard | null, now: SeaBoard): (readonly number[])[] {
  if (!before || before.no !== now.no) return [];
  const down = new Set(before.ships.filter((ship) => isSunk(before, ship)).map((ship) => ship.join()));
  return now.ships.filter((ship) => isSunk(now, ship) && !down.has(ship.join()));
}

export const shipsAfloat = (board: SeaBoard) => board.ships.filter((ship) => !isSunk(board, ship)).length;

const STEPS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Where an arrow key takes the aim; it stops at the edge of the sea. Null for any other key. */
export function moveAim(cell: number, key: string): number | null {
  const step = STEPS[key];
  if (!step) return null;
  const col = Math.min(SIDE - 1, Math.max(0, (cell % SIDE) + step[0]));
  const row = Math.min(SIDE - 1, Math.max(0, Math.floor(cell / SIDE) + step[1]));
  return row * SIDE + col;
}

/** First square not shot yet, from the middle outwards, so the keyboard starts where ships are likeliest. */
export function firstFree(shot: readonly number[]): number | null {
  const middle = (SIDE - 1) / 2;
  const far = (cell: number) => Math.abs((cell % SIDE) - middle) + Math.abs(Math.floor(cell / SIDE) - middle);
  const free = shot.flatMap((mark, cell) => (mark === 0 ? [cell] : [])).sort((a, b) => far(a) - far(b) || a - b);
  return free[0] ?? null;
}

export const secondsLeft = (deadline: number, clock: number) => Math.max(0, Math.ceil((deadline - clock) / 1000));

/** What landed, in words, for the line under the clock and for screen readers. */
export function describeShots(shots: readonly Shot[], sunk: number, incoming: boolean): string | null {
  if (shots.length === 0) return null;
  const parts = shots.map(({ cell, hit }) => `${cellName(cell)} ${hit ? "trúng" : "trượt"}`).join(", ");
  const down = sunk > 0 ? (incoming ? ` Bạn mất ${sunk} tàu.` : ` Chìm ${sunk} tàu!`) : "";
  return `${incoming ? "Bị bắn" : "Bạn bắn"}: ${parts}.${down}`;
}
