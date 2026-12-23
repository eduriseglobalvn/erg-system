import fieldUrl from "@/features/games/hack/assets/network-field.webp?url";
import { hk } from "@/features/games/hack/hack-tokens";

const FIELD = { width: 1600, height: 900 } as const;

/** Where the machines stand in the render, in % of the picture (printed by scripts/game-art/firewall/scene.py). */
const SPOTS = {
  me: { x: 42.5, y: 51.2 },
  // The three machines a right answer lets the player break into, left to right.
  nodes: [{ x: 21.5, y: 39.2 }, { x: 77.1, y: 30.5 }, { x: 72.2, y: 49.7 }],
  victim: { x: 24.9, y: 23.8 },
} as const;

const NS = "http://www.w3.org/2000/svg";
const c = hk.color;
const at = (spot: { x: number; y: number }) => ({ x: (spot.x / 100) * FIELD.width, y: (spot.y / 100) * FIELD.height + 40 });
const BACK_OUT = "cubic-bezier(.2, 1.5, .4, 1)";

export type StageTone = "gain" | "none" | "hack";
export type StageEvents = { onPick: (slot: number) => void };
export type HackStage = {
  /** Nothing to do on the network: the question is up. */
  idle: () => void;
  /** Three machines wait to be broken into. */
  pick: () => void;
  /** The player chose a machine: the line goes out while the server answers. */
  breach: (slot: number) => void;
  /** What the machine held. */
  reveal: (slot: number, text: string, kind: StageTone) => void;
  /** A hack command: the game aimed it at a classmate, the player has to guess the password. */
  guess: (name: string) => void;
  /** How the guess went. */
  hackResult: (ok: boolean, text: string) => void;
  /** Somebody took coins from this player. */
  alarm: (text: string) => void;
  destroy: () => void;
};

type Attrs = Record<string, string | number>;

function make<K extends keyof SVGElementTagNameMap>(parent: Element, name: K, attrs: Attrs = {}, css = ""): SVGElementTagNameMap[K] {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  if (css) node.setAttribute("style", css);
  return parent.appendChild(node);
}

/** jsdom has no Web Animations: there the picture just does not move. */
const move = (node: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => node.animate?.(frames, options);
const show = (node: SVGElement, on: boolean) => node.setAttribute("visibility", on ? "visible" : "hidden");
const CENTRED = "transform-box: fill-box; transform-origin: center;";
const LABEL = `font-family: 'Be Vietnam Pro', sans-serif; font-weight: bold; paint-order: stroke; stroke-linejoin: round; ${CENTRED}`;

/**
 * The network the player attacks: three machines to break into, the data coming home, the hack on a classmate.
 * One still picture with shapes over it, so it is SVG: no canvas, and the machines are real buttons.
 */
export function startHackStage(parent: HTMLElement, events: StageEvents): HackStage {
  const root = make(parent, "svg", { viewBox: `0 0 ${FIELD.width} ${FIELD.height}`, width: "100%", height: "100%" }, "display: block;");
  make(root, "image", { href: fieldUrl, width: FIELD.width, height: FIELD.height });
  const beam = make(root, "line", { "stroke-width": 8, "stroke-linecap": "round", pathLength: 1, "stroke-dasharray": 1, opacity: 0.9, visibility: "hidden" });
  let picking = false;

  const nodes = SPOTS.nodes.map((spot, slot) => {
    const { x, y } = at(spot);
    const group = make(root, "g", { role: "button", "aria-label": `Xâm nhập máy ${slot + 1}`, visibility: "hidden" }, "cursor: pointer; outline-offset: 6px;");
    const ring = make(group, "circle", { cx: x, cy: y, r: 74, "stroke-width": 6 }, CENTRED);
    const label = make(group, "text", { x, y, "text-anchor": "middle", "dominant-baseline": "central", "font-size": hk.fs[40], stroke: c.bg, "stroke-width": 8 }, LABEL);
    const choose = () => {
      if (picking) events.onPick(slot);
    };
    group.addEventListener("click", choose);
    group.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      choose();
    });
    const pulse = move(ring, [{ transform: "scale(1)" }, { transform: "scale(1.18)" }], { duration: 700, direction: "alternate", iterations: Infinity, easing: "ease-in-out", delay: slot * 160 });
    return { group, ring, label, pulse };
  });

  const spot = at(SPOTS.victim);
  const victim = make(root, "g", { visibility: "hidden" });
  const target = make(victim, "circle", { cx: spot.x, cy: spot.y, r: 80, fill: c.red, "fill-opacity": 0.16, stroke: c.red, "stroke-width": 6 }, CENTRED);
  move(target, [{ transform: "scale(1)" }, { transform: "scale(1.2)" }], { duration: 500, direction: "alternate", iterations: Infinity });
  const victimName = make(victim, "text", { x: spot.x, y: spot.y - 104, "text-anchor": "middle", "font-size": hk.fs[30], fill: c.errText, stroke: c.errPanel, "stroke-width": 14 }, LABEL);

  const cubes = make(root, "g");
  const banner = make(root, "text", { x: FIELD.width / 2, y: 70, "text-anchor": "middle", "dominant-baseline": "central", "font-size": hk.fs[64], stroke: c.bg, "stroke-width": 12 }, LABEL);
  const flash = make(root, "rect", { width: FIELD.width, height: FIELD.height, opacity: 0 }, "pointer-events: none;");

  const say = (text: string, color: string) => {
    banner.textContent = text;
    banner.setAttribute("fill", color);
    move(banner, [{ transform: "scale(.7)" }, { transform: "scale(1)" }], { duration: 220, easing: BACK_OUT });
  };
  const paint = (slot: number, color: string, width: number, fill: number) => {
    const { ring } = nodes[slot];
    ring.setAttribute("stroke", color);
    ring.setAttribute("stroke-width", String(width));
    ring.setAttribute("fill", color);
    ring.setAttribute("fill-opacity", String(fill));
  };
  /** Draws the connection from one machine to another, growing over `ms`. */
  const line = (from: { x: number; y: number }, to: { x: number; y: number }, color: string, ms: number) => {
    for (const [key, value] of Object.entries({ x1: from.x, y1: from.y, x2: to.x, y2: to.y, stroke: color })) beam.setAttribute(key, String(value));
    show(beam, true);
    move(beam, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: ms, easing: "ease-out" });
  };
  /** Data cubes fly home, one after another. */
  const carry = (from: { x: number; y: number }, count: number) => {
    const home = at(SPOTS.me);
    for (let index = 0; index < count; index++) {
      const cube = make(cubes, "rect", { x: -14, y: -14, width: 28, height: 28, fill: c.yellow, stroke: c.white, "stroke-width": 3, opacity: 0 });
      const flight = move(cube, [
        { opacity: 1, transform: `translate(${from.x}px, ${from.y}px) rotate(0deg)` },
        { opacity: 1, transform: `translate(${home.x}px, ${home.y}px) rotate(270deg)` },
      ], { duration: 650, delay: 250 + index * 90, easing: "ease-in" });
      if (flight) flight.onfinish = () => cube.remove();
      else cube.remove();
    }
  };
  const shake = (ms: number, px: number) => move(root, [{ transform: "translate(0)" }, { transform: `translate(${px}px, ${-px}px)` }, { transform: `translate(${-px}px, ${px}px)` }, { transform: "translate(0)" }], { duration: 110, iterations: Math.round(ms / 110) });
  const blink = (color: string, ms: number) => {
    flash.setAttribute("fill", color);
    move(flash, [{ opacity: 0.45 }, { opacity: 0 }], { duration: ms, easing: "ease-out" });
  };

  const stage: HackStage = {
    idle() {
      picking = false;
      show(beam, false);
      banner.textContent = "";
      for (const node of nodes) {
        show(node.group, false);
        node.group.removeAttribute("tabindex");
        node.label.textContent = "";
      }
      show(victim, false);
    },
    pick() {
      stage.idle();
      picking = true;
      say("CHỌN 1 MÁY ĐỂ XÂM NHẬP", c.green);
      nodes.forEach((node, slot) => {
        show(node.group, true);
        node.group.setAttribute("opacity", "1");
        node.group.setAttribute("tabindex", "0");
        paint(slot, c.green, 6, 0.14);
        // The prize of the last round stays large until here.
        for (const held of node.label.getAnimations?.() ?? []) held.cancel();
        node.label.textContent = String(slot + 1);
        node.label.setAttribute("fill", c.white);
        node.pulse?.play();
      });
    },
    breach(slot) {
      picking = false;
      say("ĐANG XÂM NHẬP...", c.cyan);
      nodes.forEach((node, index) => {
        if (index !== slot) node.group.setAttribute("opacity", "0.25");
        node.pulse?.pause();
      });
      line(at(SPOTS.me), at(SPOTS.nodes[slot]), c.cyan, 350);
    },
    reveal(slot, text, kind) {
      const color = kind === "gain" ? c.yellow : kind === "hack" ? c.red : c.dim;
      picking = false;
      nodes.forEach((node, index) => {
        node.pulse?.pause();
        show(node.group, true);
        node.group.setAttribute("opacity", index === slot ? "1" : "0.2");
      });
      paint(slot, color, 8, 0.22);
      const { label } = nodes[slot];
      label.textContent = text;
      label.setAttribute("fill", color);
      move(label, [{ transform: "scale(0)" }, { transform: "scale(1.5)" }], { duration: 420, easing: BACK_OUT, fill: "forwards" });
      say(kind === "gain" ? `LẤY ĐƯỢC ${text}` : kind === "hack" ? "TÌM THẤY LỆNH HACK!" : "MÁY TRỐNG", color);
      if (kind === "gain") carry(at(SPOTS.nodes[slot]), 5);
    },
    guess(name) {
      picking = false;
      for (const node of nodes) show(node.group, false);
      victimName.textContent = name;
      show(victim, true);
      say("DÒ MẬT KHẨU", c.red);
      line(at(SPOTS.me), at(SPOTS.victim), c.red, 500);
    },
    hackResult(ok, text) {
      say(text, ok ? c.yellow : c.pink);
      if (ok) {
        blink(c.yellow, 260);
        carry(at(SPOTS.victim), 10);
      } else {
        shake(320, 6);
        show(beam, false);
      }
    },
    alarm(text) {
      shake(450, 9);
      blink(c.red, 300);
      const note = make(root, "text", { x: FIELD.width / 2, y: FIELD.height - 90, "text-anchor": "middle", "font-size": hk.fs[40], fill: c.errText, stroke: c.errPanel, "stroke-width": 22 }, LABEL);
      note.textContent = text;
      const gone = move(note, [{ opacity: 1 }, { opacity: 0 }], { delay: 2200, duration: 500, fill: "forwards" });
      if (gone) gone.onfinish = () => note.remove();
      else window.setTimeout(() => note.remove(), 2700);
    },
    destroy: () => root.remove(),
  };
  stage.idle();
  return stage;
}
