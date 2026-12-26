// Đại Chiến Bóng Nước as the browser knows it: a copy of the table the server keeps. The server decides everything
// that counts (maze, water balloons, the splash, who is caught, the score); the browser only walks its own player
// ahead of the answer. A "kernel" in this code and on the wire is a water balloon.

/** What a crate leaves behind: points (STAR, GEM), one more balloon, a longer splash, quicker feet. */
export type PopItem = "STAR" | "GEM" | "MORE" | "REACH" | "FAST";
export type PopPawn = {
  id: string;
  name: string;
  /** Place at the table: corner and colour. */
  seat: number;
  x: number;
  y: number;
  kernels: number;
  reach: number;
  speed: number;
  shield: boolean;
  /** Game time at which a caught player is back; 0 while on the board. */
  down: number;
  safe: number;
  away: boolean;
  /** Levels earned at the station of this round. */
  gifts: number;
  score: number;
  /** "species:level" of the PET the player is drawn as, or "". */
  look: string;
};
export type PopKernel = { id: number; cell: number; seat: number; reach: number; at: number };
export type PopRules = { stationMs: number; playMs: number; fuseMs: number; blastMs: number; downMs: number; stepMs: number[]; seats: number[][] };

export type PopTable = {
  table: number;
  round: number;
  w: number;
  h: number;
  /** One character a square: "." floor, "#" wall, "x" crate. */
  cells: string[];
  pawns: Map<string, PopPawn>;
  kernels: Map<number, PopKernel>;
  items: Map<number, PopItem>;
  rules: PopRules;
};

export type PopEvent =
  | { k: "m"; seat: number; x: number; y: number }
  | ({ k: "b" } & PopKernel)
  | { k: "x"; ids: number[]; cells: number[]; crates: number[]; drops: [number, PopItem][] }
  | ({ k: "p" } & PopPawn)
  | { k: "t"; cell: number; seat: number };

export const FLOOR = ".";
export const WALL = "#";
export const CRATE = "x";

/** Colour of a seat: the ring under a player, their kernels and their line in the list. */
export const SEAT_COLORS = ["#ff5d5d", "#4d9bff", "#3ecf7a", "#ffb02e", "#b57bff", "#ff7ac8"] as const;
export const seatColor = (seat: number) => SEAT_COLORS[seat % SEAT_COLORS.length];

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** The whole table as the server sends it; null for anything else. */
export function readTable(data: unknown): PopTable | null {
  if (!isRecord(data) || typeof data.cells !== "string" || !Array.isArray(data.pawns) || !isRecord(data.rules)) return null;
  const w = Number(data.w);
  const h = Number(data.h);
  if (!(w > 0 && h > 0) || data.cells.length !== w * h) return null;
  return {
    table: Number(data.table),
    round: Number(data.round),
    w,
    h,
    cells: [...data.cells],
    pawns: new Map((data.pawns as PopPawn[]).map((pawn) => [pawn.id, { ...pawn }])),
    kernels: new Map(((data.kernels ?? []) as PopKernel[]).map((kernel) => [kernel.id, kernel])),
    items: new Map((data.items ?? []) as [number, PopItem][]),
    rules: data.rules as PopRules,
  };
}

/** The events of one message; anything that is not a list of them reads as none. */
export function readEvents(data: unknown): PopEvent[] {
  return isRecord(data) && Array.isArray(data.events) ? (data.events as PopEvent[]) : [];
}

export const pawnAtSeat = (table: PopTable, seat: number) => [...table.pawns.values()].find((pawn) => pawn.seat === seat);

/**
 * What the server said happened, in order. `me` walks ahead of the server, so its own steps and its place in a
 * report are left alone while it is on the board; the place is taken when it comes back from being caught.
 */
export function applyEvent(table: PopTable, event: PopEvent, me: string) {
  switch (event.k) {
    case "m": {
      const pawn = pawnAtSeat(table, event.seat);
      if (pawn && pawn.id !== me) Object.assign(pawn, { x: event.x, y: event.y });
      break;
    }
    case "b":
      table.kernels.set(event.id, { id: event.id, cell: event.cell, seat: event.seat, reach: event.reach, at: event.at });
      break;
    case "x":
      for (const id of event.ids) table.kernels.delete(id);
      for (const cell of event.crates) table.cells[cell] = FLOOR;
      for (const [cell, item] of event.drops) table.items.set(cell, item);
      break;
    case "t":
      table.items.delete(event.cell);
      break;
    case "p": {
      const { k: _k, ...next } = event;
      const known = table.pawns.get(next.id);
      const walking = known && next.id === me && known.down === 0 && next.down === 0 && !next.away;
      table.pawns.set(next.id, walking ? { ...next, x: known.x, y: known.y } : next);
      break;
    }
  }
}

/** May a player step onto this square? Other players are no obstacle; a kernel is, also one's own once left. */
export function free(table: PopTable, x: number, y: number) {
  if (x < 0 || y < 0 || x >= table.w || y >= table.h) return false;
  const cell = y * table.w + x;
  if (table.cells[cell] !== FLOOR) return false;
  for (const kernel of table.kernels.values()) if (kernel.cell === cell) return false;
  return true;
}

/** Where the match stands on the shared game clock: every round is a station of questions, then play. */
export function phaseAt(rules: PopRules, t: number) {
  const length = rules.stationMs + rules.playMs;
  const into = ((t % length) + length) % length;
  const station = into < rules.stationMs;
  return { round: Math.floor(t / length), station, leftMs: station ? rules.stationMs - into : length - into };
}

/** Players of a table, best score first; the name settles a tie so the list does not jump. */
export const ranked = (table: PopTable) => [...table.pawns.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "vi"));
