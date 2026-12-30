// Đại Chiến Bóng Nước as the browser knows it: a copy of the table the server keeps. The server decides everything
// that counts (maze, water balloons, the splash, who is trapped, the score); the browser only walks its own player
// ahead of the answer. A "kernel" in this code and on the wire is a water balloon.

/** What a crate leaves behind: points (STAR), one more balloon, a longer splash, quicker feet. */
export type PopItem = "STAR" | "MORE" | "REACH" | "FAST";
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
  /** Game time at which the bubble around a trapped player bursts; 0 while not trapped. */
  trap: number;
  /** Game time at which a soaked player is back; 0 while on the board. */
  down: number;
  /** Answering at a golden chest: stands still, and no water reaches them. */
  chest: boolean;
  safe: number;
  away: boolean;
  score: number;
  /** Points of this round, and rivals trapped in the whole match. */
  round: number;
  catches: number;
  /** "species:level" of the PET the player is drawn as, or "". */
  look: string;
};
/** `seat` is -1 for a balloon of the rain at the end of a round. */
export type PopKernel = { id: number; cell: number; seat: number; reach: number; at: number };
export type PopRules = { introMs: number; playMs: number; rainMs: number; fuseMs: number; blastMs: number; trapMs: number; soakMs: number; stepMs: number[]; seats: number[][] };

export type PopTable = {
  table: number;
  round: number;
  w: number;
  h: number;
  /** One character a square: "." floor, "#" wall, "x" crate, "q" golden chest, "o" a chest that was just opened. */
  cells: string[];
  pawns: Map<string, PopPawn>;
  kernels: Map<number, PopKernel>;
  items: Map<number, PopItem>;
  /** Who had the most points of the round before; "" for nobody. */
  best: string;
  rules: PopRules;
};

/** Something worth a line on the screen: who (seat), by whom (seat, -1 for nobody), and what a chest gave ("" for nothing). */
export type PopNote = { k: "n"; what: "trap" | "free" | "soak" | "chest"; seat: number; by: number; item: PopItem | "" };

export type PopEvent =
  | { k: "m"; seat: number; x: number; y: number }
  | ({ k: "b" } & PopKernel)
  | { k: "x"; ids: number[]; cells: number[]; crates: number[]; drops: [number, PopItem][] }
  | ({ k: "p" } & PopPawn)
  | { k: "t"; cell: number; seat: number }
  | { k: "c"; cell: number; v: string }
  | PopNote;

export const FLOOR = ".";
export const WALL = "#";
export const CRATE = "x";
export const CHEST = "q";
export const CHEST_SHUT = "o";
const SOLID = [WALL, CHEST, CHEST_SHUT];

/** Colour of a seat: the ring under a player, their kernels and their line in the list. */
export const SEAT_COLORS = ["#ff5d5d", "#4d9bff", "#3ecf7a", "#ffb02e", "#b57bff", "#ff7ac8"] as const;
/** A balloon nobody dropped. */
const RAIN_COLOR = "#eef6ff";
export const seatColor = (seat: number) => (seat < 0 ? RAIN_COLOR : SEAT_COLORS[seat % SEAT_COLORS.length]);

/** In a bubble, soaked, answering at a chest or offline: such a player neither walks nor drops. */
export const held = (pawn: PopPawn) => pawn.trap > 0 || pawn.down > 0 || pawn.chest || pawn.away;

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
    best: typeof data.best === "string" ? data.best : "",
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
 * report are left alone while it walks; the place is taken whenever it is held (bubble, soaked, chest).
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
    case "c":
      table.cells[event.cell] = event.v;
      break;
    case "n":
      break;
    case "p": {
      const { k: _k, ...next } = event;
      const known = table.pawns.get(next.id);
      const walking = known && next.id === me && !held(known) && !held(next);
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

/** The squares the water of a balloon will reach: a wall or a chest stops it, a crate stops it and gets wet. */
export function reachOf(table: PopTable, kernel: PopKernel) {
  const cells = [kernel.cell];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (let step = 1; step <= kernel.reach; step++) {
      const x = (kernel.cell % table.w) + dx * step;
      const y = Math.floor(kernel.cell / table.w) + dy * step;
      if (x < 0 || y < 0 || x >= table.w || y >= table.h) break;
      const kind = table.cells[y * table.w + x];
      if (SOLID.includes(kind)) break;
      cells.push(y * table.w + x);
      if (kind === CRATE) break;
    }
  }
  return cells;
}

/** Where the match stands on the shared game clock: every round is a look at the new maze, then play that ends in rain. */
export function phaseAt(rules: PopRules, t: number) {
  const length = rules.introMs + rules.playMs;
  const into = ((t % length) + length) % length;
  const intro = into < rules.introMs;
  return { round: Math.floor(t / length), intro, rain: !intro && length - into <= rules.rainMs, leftMs: intro ? rules.introMs - into : length - into };
}

/** Players of a table, best score first; the name settles a tie so the list does not jump. */
export const ranked = (table: PopTable) => [...table.pawns.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "vi"));
