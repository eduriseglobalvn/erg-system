// The hand of a player who places ships: what lies where, which ship is held and where it would land. No drawing here.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { ClientMessage } from "@/features/games/game-types";
import { berthCells, emptyLayout, fits, heldBerth, randomLayout, turned, type Berth, type Layout, type Water } from "@/features/games/sea/engine/sea-fleet";
import { moveAim } from "@/features/games/sea/engine/sea-view";

/** `grip`: which of its squares the ship is held by. `back`: where it lay before, to return there when it does not fit. */
type Held = { index: number; across: boolean; grip: number; cell: number | null; x: number; y: number; back: Berth | null; moved: boolean; keys: boolean };

/** One turn of the wheel, or one swipe on a touchpad, is many events. */
const WHEEL_MS = 300;
/** Fewer pixels than this is a click, not a drag. */
const CLICK_PX = 6;

export type Placing = ReturnType<typeof usePlacing>;

/** With another `water` the hand starts again: every level has a sea and ships of its own. */
export function usePlacing(water: Water, open: boolean, send: (message: ClientMessage) => boolean, cellAt: (x: number, y: number) => number | null) {
  const { side, sizes } = water;
  const [layout, setLayout] = useState<Layout>(() => emptyLayout(water));
  const [at, setAt] = useState(water);
  const [held, setHeld] = useState<Held | null>(null);
  const [note, setNote] = useState<string | null>(null);
  /** How a ship lies when it is taken out of the dock. */
  const [lying, setLying] = useState(true);
  const start = useRef({ x: 0, y: 0 });
  if (at !== water) {
    setAt(water);
    setLayout(emptyLayout(water));
    setHeld(null);
    setNote(null);
  }

  const berth = held && held.cell !== null ? heldBerth(held.index, held.cell, held.grip, held.across, water) : null;
  const ok = held !== null && berth !== null && fits(layout, held.index, berth, water);

  const put = (index: number, at: Berth | null) => setLayout((now) => now.map((one, no) => (no === index ? at : one)));

  const drop = () => {
    if (!held) return;
    setHeld(null);
    if (!held.moved && !held.keys) {
      // Only clicked: a ship on the water turns, one in the dock stays there.
      if (!held.back) return;
      const next = turned([...layout].map((one, no) => (no === held.index ? held.back : one)), held.index, water);
      put(held.index, next ?? held.back);
      return setNote(next ? null : "Không đủ chỗ để xoay ở đây, kéo tàu sang chỗ khác nhé.");
    }
    if (ok) {
      put(held.index, berth);
      return setNote(null);
    }
    // Dropped outside the sea: back to the dock. On another ship: back to where it was.
    put(held.index, berth ? held.back : null);
    setNote(berth ? "Chỗ đó vướng rồi, thử ô khác nhé." : null);
  };
  const turn = () => setHeld((now) => now && { ...now, across: !now.across, moved: true });
  const cancel = () => {
    if (held) put(held.index, held.back);
    setHeld(null);
  };

  /** Takes a ship out of the dock, or off the water when it lies there already. */
  const take = (index: number, x: number, y: number, keys = false) => {
    if (!open) return;
    const back = layout[index];
    const size = sizes[index];
    start.current = { x, y };
    put(index, null);
    setNote(null);
    // By keyboard the ship is held by its first square, and starts where it lay or near the middle.
    const middle = Math.floor((side - size) / 2) * (side + 1);
    setHeld({ index, across: back?.across ?? lying, grip: keys ? 0 : Math.floor(size / 2), cell: keys ? (back?.cell ?? middle) : null, x, y, back, moved: false, keys });
  };
  /** Pressed on the sea: takes the ship under the pointer, by the square it was pressed on. */
  const grab = (x: number, y: number) => {
    const cell = open && !held ? cellAt(x, y) : null;
    if (cell === null) return;
    const index = layout.findIndex((one, no) => one && berthCells(one, sizes[no], side).includes(cell));
    const back = layout[index];
    if (!back) return;
    start.current = { x, y };
    put(index, null);
    setHeld({ index, across: back.across, grip: berthCells(back, sizes[index], side).indexOf(cell), cell, x, y, back, moved: false, keys: false });
  };

  const hand = useRef({ drop, turn, cancel, cellAt });
  useEffect(() => {
    hand.current = { drop, turn, cancel, cellAt };
  });
  const holding = held !== null;
  const keys = held?.keys === true;
  useEffect(() => {
    if (!holding) return undefined;
    const listen = new AbortController();
    const { signal } = listen;
    const block = (event: Event) => event.preventDefault();
    window.addEventListener("keydown", (event) => {
      if (event.key === "r" || event.key === "R") return hand.current.turn();
      if (event.key === "Escape") return hand.current.cancel();
      if (!keys) return undefined;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (!event.repeat) hand.current.drop();
        return undefined;
      }
      if (moveAim(0, event.key, side) === null) return undefined;
      event.preventDefault();
      return setHeld((now) => now && { ...now, cell: moveAim(now.cell ?? 0, event.key, side) });
    }, { signal });
    if (!keys) {
      window.addEventListener("pointermove", ({ clientX: x, clientY: y }) => setHeld((now) => now && { ...now, x, y, cell: hand.current.cellAt(x, y), moved: now.moved || Math.hypot(x - start.current.x, y - start.current.y) > CLICK_PX }), { signal });
      window.addEventListener("pointerup", ({ button }) => button === 0 && hand.current.drop(), { signal });
      window.addEventListener("pointercancel", () => hand.current.cancel(), { signal });
      window.addEventListener("pointerdown", ({ button }) => button === 2 && hand.current.turn(), { signal });
      window.addEventListener("contextmenu", block, { signal });
      let turnedAt = -WHEEL_MS;
      window.addEventListener("wheel", ({ timeStamp }) => {
        if (timeStamp - turnedAt < WHEEL_MS) return;
        turnedAt = timeStamp;
        hand.current.turn();
      }, { signal, passive: true });
    }
    return () => listen.abort();
  }, [holding, keys, side]);

  // The server hears of every drop: when the time runs out, the ships already placed stay, the others get a random place.
  const placed = layout.filter(Boolean).length;
  useEffect(() => {
    if (!open || holding || placed === 0) return;
    send({ type: "sea.place", data: { ships: randomLayout(water, layout) as Berth[], ready: false } });
  }, [open, holding, placed, layout, water, send]);
  const done = useCallback(() => {
    if (placed === sizes.length) send({ type: "sea.place", data: { ships: layout as Berth[], ready: true } });
  }, [placed, layout, sizes, send]);

  const ships = useMemo(() => layout.flatMap((one, no) => (one ? [berthCells(one, sizes[no], side)] : [])), [layout, sizes, side]);
  const spot = berth && held ? berthCells(berth, sizes[held.index], side).join() : "";
  const ghost = useMemo(() => (spot ? { cells: spot.split(",").map(Number), ok } : null), [spot, ok]);
  return { layout, held, ghost, ships, note, all: placed === sizes.length, lying, flip: () => setLying((now) => !now), take, grab, done, shuffle: () => { setNote(null); setHeld(null); setLayout(randomLayout(water)); }, clear: () => { setNote(null); setLayout(emptyLayout(water)); } };
}
