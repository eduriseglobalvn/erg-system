// The running table in the browser: takes what the server says, walks the student's own player one square ahead of
// the server's answer, and says where everybody is drawn right now. No DOM here, so the rules of walking are tested.
import { CHEST, applyEvent, free, held, phaseAt, type PopEvent, type PopPawn, type PopTable } from "@/features/games/pop/engine/pop-model";
import type { Facing, PopSheet } from "@/features/games/pop/engine/pop-sheet";
import { BREAK_MS, PUFF_FADE_MS, type PawnShow } from "@/features/games/pop/engine/pop-view";

export type Dir = "up" | "down" | "left" | "right";
const DELTA: Record<Dir, readonly [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const LONG_AGO = -1e9;
/** A step that follows the last one within this many ms starts where that one ended: the pace stays exact. */
const CHAIN_MS = 60;
/** The legs keep moving this long after a step, so a run does not stutter between squares. */
const RUN_ON_MS = 50;
/** A held key bumps a chest once, not every frame. */
const BUMP_EVERY_MS = 500;

type Walk = { fromX: number; fromY: number; toX: number; toY: number; start: number; dur: number; facing: Facing; flip: boolean };
type Send = (type: "pop.move" | "pop.drop", data: { x: number; y: number } | Record<string, never>) => void;

export class PopPlay {
  table: PopTable | null = null;
  /** Grows whenever walls or crates change. */
  maze = 0;
  blasts: { cell: number; from: number }[] = [];
  breaking: { cell: number; from: number }[] = [];
  private readonly walks = new Map<string, Walk>();
  private bumpedAt = LONG_AGO;
  private readonly me: string;
  private readonly send: Send;

  constructor(me: string, send: Send) {
    this.me = me;
    this.send = send;
  }

  /** The whole table again: a new round, a reconnect, a newcomer. */
  load(table: PopTable) {
    this.table = table;
    this.maze += 1;
    this.blasts = [];
    this.breaking = [];
    this.walks.clear();
    for (const pawn of table.pawns.values()) this.stand(pawn);
  }

  private stand(pawn: PopPawn) {
    const before = this.walks.get(pawn.id);
    this.walks.set(pawn.id, { fromX: pawn.x, fromY: pawn.y, toX: pawn.x, toY: pawn.y, start: LONG_AGO, dur: 0, facing: before?.facing ?? 0, flip: before?.flip ?? false });
  }

  private spot(walk: Walk, ms: number) {
    const part = walk.dur > 0 ? Math.min(1, Math.max(0, (ms - walk.start) / walk.dur)) : 1;
    return { x: walk.fromX + (walk.toX - walk.fromX) * part, y: walk.fromY + (walk.toY - walk.fromY) * part };
  }

  private static face(walk: Walk, dx: number, dy: number) {
    walk.facing = dy > 0 ? 0 : dy < 0 ? 1 : 2;
    if (dx !== 0) walk.flip = dx < 0;
  }

  /** What the server said happened. True when a player's numbers changed (the HUD shows them). */
  apply(events: readonly PopEvent[], ms: number) {
    const { table } = this;
    if (!table) return false;
    let changed = false;
    for (const event of events) {
      const before = event.k === "p" ? table.pawns.get(event.id) : undefined;
      applyEvent(table, event, this.me);
      if (event.k === "m") {
        const pawn = [...table.pawns.values()].find(({ seat }) => seat === event.seat);
        const walk = pawn && this.walks.get(pawn.id);
        if (!pawn || !walk || pawn.id === this.me) continue;
        const from = this.spot(walk, ms);
        PopPlay.face(walk, event.x - walk.toX, event.y - walk.toY);
        Object.assign(walk, { fromX: from.x, fromY: from.y, toX: event.x, toY: event.y, start: ms, dur: table.rules.stepMs[pawn.speed] ?? 250 });
      } else if (event.k === "x") {
        for (const cell of event.cells) this.blasts.push({ cell, from: ms });
        for (const cell of event.crates) this.breaking.push({ cell, from: ms });
        if (event.crates.length) this.maze += 1;
      } else if (event.k === "p") {
        changed = true;
        const pawn = table.pawns.get(event.id);
        const walk = this.walks.get(event.id);
        if (!pawn) continue;
        // In a bubble, soaked back to the seat, at a chest, or just out of one of these: the player is where the server has it.
        if (!walk || !before || held(before) || held(pawn)) this.stand(pawn);
      }
    }
    return changed;
  }

  /** The server refused a step: the player stands where the server has it. */
  fix(x: number, y: number) {
    const pawn = this.table?.pawns.get(this.me);
    if (!pawn) return;
    pawn.x = x;
    pawn.y = y;
    this.stand(pawn);
  }

  /**
   * Called every frame with the key held or tapped, if any: starts the next step when the last one is done.
   * False while the last step is still under way: a tapped key waits for its turn.
   */
  step(dir: Dir | null, t: number, ms: number) {
    const { table } = this;
    const pawn = table?.pawns.get(this.me);
    const walk = this.walks.get(this.me);
    if (!table || !pawn || !walk || !dir || held(pawn)) return true;
    const end = walk.start + walk.dur;
    if (ms < end) return false;
    if (phaseAt(table.rules, t).intro) return true;
    const [dx, dy] = DELTA[dir];
    PopPlay.face(walk, dx, dy);
    if (table.cells[(pawn.y + dy) * table.w + pawn.x + dx] === CHEST && pawn.x + dx >= 0 && pawn.x + dx < table.w) {
      // Walking into a golden chest opens it; the server says who was first.
      if (ms - this.bumpedAt < BUMP_EVERY_MS) return true;
      this.bumpedAt = ms;
      this.send("pop.move", { x: pawn.x + dx, y: pawn.y + dy });
      return true;
    }
    if (!free(table, pawn.x + dx, pawn.y + dy)) return true;
    Object.assign(walk, { fromX: pawn.x, fromY: pawn.y, toX: pawn.x + dx, toY: pawn.y + dy, start: ms - end < CHAIN_MS ? end : ms, dur: table.rules.stepMs[pawn.speed] ?? 250 });
    pawn.x += dx;
    pawn.y += dy;
    this.send("pop.move", { x: pawn.x, y: pawn.y });
    return true;
  }

  /** Asks the server to drop a water balloon; it appears when the server says so. */
  drop(t: number) {
    const { table } = this;
    const pawn = table?.pawns.get(this.me);
    if (!table || !pawn || held(pawn) || phaseAt(table.rules, t).intro) return;
    this.send("pop.drop", {});
  }

  /** Everybody as drawn at `ms`; water and broken crates that are over are forgotten. */
  shows(ms: number, sheetOf: (pawn: PopPawn) => PopSheet | null): PawnShow[] {
    const { table } = this;
    if (!table) return [];
    const blastMs = table.rules.blastMs + PUFF_FADE_MS;
    if (this.blasts.length && ms - this.blasts[0].from > blastMs) this.blasts = this.blasts.filter(({ from }) => ms - from <= blastMs);
    if (this.breaking.length && ms - this.breaking[0].from > BREAK_MS) this.breaking = this.breaking.filter(({ from }) => ms - from <= BREAK_MS);
    return [...table.pawns.values()].flatMap((pawn) => {
      const walk = this.walks.get(pawn.id);
      if (!walk) return [];
      return [{ pawn, ...this.spot(walk, ms), facing: walk.facing, flip: walk.flip, walking: ms < walk.start + walk.dur + RUN_ON_MS, me: pawn.id === this.me, sheet: sheetOf(pawn) }];
    });
  }
}
