// What the server tells a player of their group in Hải Chiến Tri Thức, and the small sums both boards read from it.
// The server keeps every fleet: of the target a player only ever gets the squares shot and the ships already sunk.

/** Squares along the sea of a group of two; every further player makes it one wider. The server says how wide. */
export const SIDE = 8;
export const MISS = 1;
export const HIT = 2;
export const FLEET_SHIPS = 4;

export type SeaPhase = "" | "PLACE" | "ASK" | "FIRE" | "SHOW";

/** A shell of this turn: whoever fired it, whose sea it fell into and what it did. */
export type SeaShell = { by: string; to: string; cell: number; hit: boolean; sunk: boolean };

export type SeaRival = {
  /** Empty for the fleet of the server, which a player alone shoots at. */
  id: string;
  name: string;
  online: boolean;
  answered: boolean;
  ready: boolean;
  score: number;
  /** "species:level" of their PET, or empty. */
  pet: string;
  no: number;
  shot: number[];
  sunk: number[][];
};

export type SeaView = {
  table: number;
  side: number;
  turn: number;
  phase: SeaPhase;
  /** On the game clock: server time minus the room's `clockZero`. */
  deadline: number;
  score: number;
  streak: number;
  /** This turn's answer; null until it came. */
  right: boolean | null;
  shells: number;
  /** The player's ships are placed for good. */
  ready: boolean;
  pet: string;
  mine: { no: number; ships: number[][]; shot: number[] };
  /** Everybody else of the group; the player may shoot at any of them. */
  rivals: SeaRival[];
  shots: SeaShell[];
};

/** One sea as a board draws it: `ships` are the player's own, or the sunk ones of a rival. `no` counts the fleets. */
export type SeaBoard = { side: number; no: number; shot: readonly number[]; ships: readonly (readonly number[])[] };
export type Shot = { cell: number; hit: boolean };

const COLUMNS = "ABCDEFGHIJKL";
export const columnName = (col: number) => COLUMNS[col];

/** "C5": column letter, then row from 1. */
export const cellName = (cell: number, side: number) => `${COLUMNS[cell % side]}${Math.floor(cell / side) + 1}`;

export const mineBoard = ({ side, mine }: SeaView): SeaBoard => ({ side, ...mine });
export const rivalBoard = (side: number, { no, shot, sunk }: SeaRival): SeaBoard => ({ side, no, shot, ships: sunk });

/** Can this rival be shot at now? A fleet that is all sunk waits for the next turn. */
export const isDown = (rival: SeaRival) => rival.sunk.length >= FLEET_SHIPS;

/** Whose sea the player looks at: the one they chose, unless there is a shell in hand and nothing left to hit there. */
export function targetOf(view: SeaView, chosen: string | null): SeaRival {
  const pick = view.rivals.find(({ id }) => id === chosen);
  if (pick && !(view.phase === "FIRE" && view.shells > 0 && isDown(pick))) return pick;
  return view.rivals.find((rival) => rival.online && !isDown(rival)) ?? pick ?? view.rivals[0];
}

/** Shells fired since `before`; none on the first look, so nothing is replayed after a reload. */
export function newShells(before: SeaView | null, now: SeaView): SeaShell[] {
  if (!before) return [];
  return before.turn === now.turn ? now.shots.slice(before.shots.length) : now.shots;
}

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
export function moveAim(cell: number, key: string, side: number): number | null {
  const step = STEPS[key];
  if (!step) return null;
  const col = Math.min(side - 1, Math.max(0, (cell % side) + step[0]));
  const row = Math.min(side - 1, Math.max(0, Math.floor(cell / side) + step[1]));
  return row * side + col;
}

/** First square not shot yet, from the middle outwards, so the keyboard starts where ships are likeliest. */
export function firstFree(shot: readonly number[], side: number): number | null {
  const middle = (side - 1) / 2;
  const far = (cell: number) => Math.abs((cell % side) - middle) + Math.abs(Math.floor(cell / side) - middle);
  const free = shot.flatMap((mark, cell) => (mark === 0 ? [cell] : [])).sort((a, b) => far(a) - far(b) || a - b);
  return free[0] ?? null;
}

export const secondsLeft = (deadline: number, clock: number) => Math.max(0, Math.ceil((deadline - clock) / 1000));

/** What this player's shells did, in words, for the line under the seas and for screen readers. */
export function describeFired(shells: readonly SeaShell[], side: number, nameOf: (id: string) => string): string | null {
  if (shells.length === 0) return null;
  const parts = shells.map(({ to, cell, hit, sunk }) => `${cellName(cell, side)} ${sunk ? "chìm tàu" : hit ? "trúng" : "trượt"}${nameOf(to) ? ` (${nameOf(to)})` : ""}`);
  return `Bạn bắn: ${parts.join(", ")}.`;
}

/** What fell into this player's sea, and who fired it. */
export function describeTaken(shells: readonly SeaShell[], side: number, nameOf: (id: string) => string): string | null {
  if (shells.length === 0) return null;
  return shells.map(({ by, cell, hit, sunk }) => `${nameOf(by)} bắn bạn: ${cellName(cell, side)} ${sunk ? "chìm mất 1 tàu" : hit ? "trúng" : "trượt"}.`).join(" ");
}
