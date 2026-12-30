// The only door between the LMS and the maze: keys in, pictures out. three.js is fetched here, and only where the
// machine can draw it; a machine that cannot, or draws it too slowly, plays on the flat board.
import type { ClientMessage } from "@/features/games/game-types";
import { readEvents, readTable, type PopNote, type PopPawn, type PopTable } from "@/features/games/pop/engine/pop-model";
import { PopPlay, type Dir } from "@/features/games/pop/engine/pop-play";
import { buddySheet, petSheet, type PopSheet } from "@/features/games/pop/engine/pop-sheet";
import type { PopView } from "@/features/games/pop/engine/pop-view";
import { startPopFlat } from "@/features/games/pop/engine/pop-view-2d";

export type PopGame = {
  kind: () => "3d" | "2d";
  /** A `pop`, `pop.ev` or `pop.fix` message of the room. */
  receive: (type: string, data: unknown) => void;
  /** Keys move the player only while this is on (never under a question). */
  control: (on: boolean) => void;
  /** The teacher paused the match, or the connection is gone: the picture stands still. */
  pause: (on: boolean) => void;
  destroy: () => void;
};

export type PopSetup = {
  me: string;
  /** The shared game clock in ms. */
  clock: () => number;
  send: (message: ClientMessage) => boolean;
  /** The table changed in a way the HUD shows: scores, levels, somebody trapped. */
  onChange: (table: PopTable) => void;
  /** Somebody was trapped, got free, was soaked or opened a chest. */
  onNote: (note: PopNote, table: PopTable) => void;
};

const KEYS: Record<string, Dir> = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
const DROP_KEYS = ["Space", "Enter"];
/** Frames a second under which the board is too slow to play on, measured over a window of this length. */
const SLOW_FPS = 25;
const WINDOW_MS = 2000;
const WARM_UP_MS = 4000;

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Starts the maze in `parent`. `?flat` in the address asks for the flat board; `?keep3d` keeps the 3D board however
 * slowly it draws (for pictures taken by a hidden browser, which draws WebGL in software).
 */
export function startPop(parent: HTMLElement, setup: PopSetup): PopGame {
  const query = new URLSearchParams(window.location.search);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const play = new PopPlay(setup.me, (type, data) => void setup.send({ type, data } as ClientMessage));
  const looks = new Map<string, PopSheet | null>();
  const held: Dir[] = [];
  /** A key let go before a frame saw it held, or pressed during a step: it still walks one square. */
  let tapped: Dir | null = null;
  let view: PopView = startPopFlat(parent);
  let controlled = false;
  let paused = false;
  let gone = false;
  let t = setup.clock();
  let frame = 0;

  const flat = () => {
    if (gone || view.kind === "2d") return;
    view.destroy();
    view = startPopFlat(parent);
  };
  if (!query.has("flat") && hasWebGL()) {
    void import("@/features/games/pop/engine/pop-view-3d").then(({ startPop3d }) => {
      if (gone) return;
      view.destroy();
      view = startPop3d(parent, flat);
    }).catch(() => {
      // No WebGL after all, or the 3D code did not load: the flat board is already there.
    });
  }

  /** A PET is drawn once, when somebody first shows up as it; until then, and when it fails, the player is Bé Giọt. */
  const sheetOf = (pawn: PopPawn) => {
    if (pawn.look) {
      if (!looks.has(pawn.look)) {
        looks.set(pawn.look, null);
        void petSheet(pawn.look).then((sheet) => looks.set(pawn.look, sheet));
      }
      const pet = looks.get(pawn.look);
      if (pet) return pet;
    }
    return buddySheet(pawn.seat);
  };

  const born = performance.now();
  let counted = 0;
  let since = born;
  let slow = 0;
  const tick = (ms: number) => {
    frame = requestAnimationFrame(tick);
    if (!paused) t = setup.clock();
    const { table } = play;
    if (!table) return;
    if (controlled && !paused && play.step(held.at(-1) ?? tapped, t, ms)) tapped = null;
    view.draw({ table, t, ms, pawns: play.shows(ms, sheetOf), blasts: play.blasts, breaking: play.breaking, maze: play.maze, calm });

    counted += 1;
    if (ms - since < WINDOW_MS) return;
    const fps = (counted * 1000) / (ms - since);
    counted = 0;
    since = ms;
    // A hidden tab draws once a second: that says nothing about the machine.
    if (document.hidden || paused || ms - born < WARM_UP_MS || query.has("keep3d")) return;
    slow = fps < SLOW_FPS ? slow + 1 : 0;
    if (slow < 2) return;
    slow = 0;
    // Never back up again: a machine that was too slow once stays on the cheaper picture.
    if (!view.lower()) flat();
  };
  frame = requestAnimationFrame(tick);

  const onKey = (event: KeyboardEvent) => {
    const down = event.type === "keydown";
    const dir = KEYS[event.code];
    if (dir) {
      const at = held.indexOf(dir);
      if (at >= 0) held.splice(at, 1);
      if (down && controlled) {
        held.push(dir);
        if (!event.repeat) tapped = dir;
      }
    }
    if (!controlled || (!dir && !DROP_KEYS.includes(event.code))) return;
    event.preventDefault();
    if (down && !dir && !event.repeat && !paused) play.drop(t);
  };
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);
  const lostFocus = () => held.splice(0);
  window.addEventListener("blur", lostFocus);
  const sized = new ResizeObserver(() => view.resize());
  sized.observe(parent);

  return {
    kind: () => view.kind,
    receive(type, data) {
      const ms = performance.now();
      if (type === "pop") {
        const table = readTable(data);
        if (!table) return;
        play.load(table);
        setup.onChange(table);
      } else if (type === "pop.ev") {
        const events = readEvents(data);
        if (!play.table) return;
        if (play.apply(events, ms)) setup.onChange(play.table);
        for (const event of events) if (event.k === "n") setup.onNote(event, play.table);
      } else if (type === "pop.fix") {
        const { x, y } = data as { x: number; y: number };
        play.fix(x, y);
      }
    },
    control(on) {
      controlled = on;
      if (!on) {
        held.splice(0);
        tapped = null;
      }
    },
    pause(on) {
      paused = on;
    },
    destroy() {
      gone = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", lostFocus);
      sized.disconnect();
      view.destroy();
    },
  };
}
