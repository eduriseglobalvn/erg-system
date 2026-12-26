/*
 * The programme of the show. Every spark is a function of time, so any second can be drawn directly.
 * No DOM here: the painter draws what this describes.
 */
import { stageFor, type Size } from "./stage";

export type Point = [x: number, y: number];
/** Index into the painter's palette (themes/erg-seasonal-new-year-eve). */
export const Paint = { White: 0, Gold: 1, Red: 2, Cream: 3, Amber: 4, Jade: 5, Rose: 6, Ember: 7 } as const;
export type Paint = (typeof Paint)[keyof typeof Paint];
export type Kind = "opener" | "peony" | "mai" | "ring" | "willow" | "far" | "digit";
export type Part = { dx: number; dy: number; c: Paint; /** Share of the burst's life. */ l: number; ph: number; /** Glitter. */ g?: boolean; ox?: number; oy?: number };
export type Burst = {
  t: number; x: number; y: number; R: number; kind: Kind; c: Paint; parts: Part[];
  /** Drag, gravity, late droop and when it starts. */
  k: number; g: number; droop: number; at: number;
  life: number; /** Length of the radial stroke. */ ray: number; /** Seconds of tail. */ tail: number;
  size: number; dim: number; /** 0.45 and up is a large one: it lights the scene and is heard. */ weight: number;
};
export type Rocket = { t: number; dur: number; x0: number; y0: number; x: number; y: number; wob: number };
export type Spark = { x: number; y: number; z: number; sx: number; sy: number; d: number; vx: number; vy: number; ph: number };
export type Show = { bursts: Burst[]; rockets: Rocket[]; sparks: Spark[]; /** Index and age of the bursts of the reduced-motion picture. */ still: [number, number][] };

/** Seconds: the year forms, falls, and the greeting comes. */
export const TEXT_IN = 17.2;
export const TEXT_FALL = 20.6;
export const GREET = 22;
/** Nothing is left in the sky after this. */
export const SHOW_END = 90;
/** Seconds before midnight that the countdown starts. */
export const COUNT = 10;

type Look = {
  /** Drag, gravity, late droop and when it starts. */
  k: number; g: number; droop: number; droopAt: number;
  life: number; /** Radial stroke. */ ray: number; /** Analytic tail, seconds. */ tail: number; /** Line width. */ width: number;
};
const KIND: Record<Exclude<Kind, "digit">, Look> = {
  opener: { k: 1.7, g: 0.15, droop: 0.04, droopAt: 0.8, life: 3.6, ray: 0.2, tail: 0.3, width: 2.4 },
  peony: { k: 2.4, g: 0.2, droop: 0.025, droopAt: 1.2, life: 2.9, ray: 0, tail: 0, width: 2.0 },
  mai: { k: 3.6, g: 0.03, droop: 0.08, droopAt: 1.5, life: 3.3, ray: 0.32, tail: 0, width: 2.0 },
  ring: { k: 3.0, g: 0.1, droop: 0.02, droopAt: 1.4, life: 2.8, ray: 0, tail: 0, width: 1.3 },
  willow: { k: 1.6, g: 0.24, droop: 0.03, droopAt: 0.9, life: 4.0, ray: 0, tail: 1.4, width: 1.3 },
  far: { k: 3.0, g: 0.2, droop: 0.06, droopAt: 1, life: 2.8, ray: 0, tail: 0, width: 1.2 },
};

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Where a spark of burst `b` is `a` seconds after it started. */
export function at(b: Burst, p: Part, a: number): Point {
  const e = 1 - Math.exp(-b.k * a);
  const late = Math.max(0, a - b.at);
  return [b.x + (p.ox ?? 0) + p.dx * b.R * e, b.y + (p.oy ?? 0) + p.dy * b.R * e + b.R * (b.g * (a - e / b.k) + b.droop * late * late)];
}

/** A burst is still drawn this many seconds after it opened. */
export const inAir = (b: Burst, age: number) => age >= 0 && age < b.life * 1.3;

/** The share of sparks drawn when `parts` are in the air, so that a phone holds its frame rate. */
export const keepRatio = (parts: number, phone: boolean, quality = 1) => Math.min(1, (phone ? 350 : 900) / (parts || 1)) * quality;
/** Spread evenly, and the same spark every frame. */
export const skipped = (i: number, keep: number) => (i * 0.618034) % 1 > keep;

type Shot = { t: number; x: number; y: number; R: number; n: number; kind: Exclude<Kind, "digit">; c: Paint; c2?: Paint };

export function buildShow(size: Size, textPoints: Point[], { digit = [], step = 3 }: { digit?: Point[]; step?: number } = {}): Show {
  const r = rng(2027);
  const { w: W, phone, lite, sky, R, quay, numSize, numMid } = stageFor(size);
  const q = lite ? 0.55 : 1;
  const bursts: Burst[] = [];
  const rockets: Rocket[] = [];

  // large bursts may pass behind the roofs, but never reach the top-right buttons
  function burstY(o: Shot) {
    const y = o.y * sky;
    const radius = o.R * R;
    return o.x * W + radius > W - (phone ? 200 : 240) ? Math.max(y, radius * (o.kind === "willow" ? 0.8 : 1) + 60) : y;
  }

  function add(o: Shot) {
    const n = Math.round(o.n * (lite && o.kind === "mai" ? 0.95 : q));
    const parts: Part[] = [];
    const { k, g, droop, droopAt, life, ray, tail, width } = KIND[o.kind];
    const part = (a: number, sp: number, c: Paint, l: number, glit?: boolean) => parts.push({ dx: Math.cos(a) * sp, dy: Math.sin(a) * sp, c, l, ph: r() * 7, g: glit });
    const glitter = (count: number) => {
      for (let j = 0; j < count; j++) part(r() * 6.283, 0.2 + 0.85 * r(), j % 3 ? Paint.Cream : o.c, 1.05 + r() * 0.3, true);
    };
    if (o.kind === "mai") {
      [1, 0.78, 0.56, 0.36].forEach((scale, layer) => {
        const m = Math.round(n * [0.48, 0.27, 0.16, 0.09][layer]!);
        for (let j = 0; j < m; j++) {
          const a = ((j + (layer % 2) * 0.5) / m) * 6.283 - Math.PI / 2;
          part(a, scale * (0.4 + 0.6 * Math.pow(Math.abs(Math.cos(2.5 * (a + Math.PI / 2))), 0.5)), layer === 0 ? Paint.Gold : layer < 3 ? Paint.Amber : Paint.Cream, 1 - layer * 0.04);
        }
      });
      for (let i = 0; i < 18; i++) part((i / 18) * 6.283, i % 2 ? 0.17 : 0.1, i % 2 ? Paint.Red : Paint.Amber, 1);
      glitter(Math.round(n * 0.06));
    } else if (o.kind === "ring") {
      const ct = Math.cos(-0.35);
      const sn = Math.sin(-0.35);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283;
        const ex = Math.cos(a) * 1.25;
        const ey = Math.sin(a) * 0.42;
        parts.push({ dx: ex * ct - ey * sn, dy: ex * sn + ey * ct, c: i % 6 ? o.c : o.c2!, l: 1, ph: r() * 7 });
      }
    } else if (o.kind === "willow") {
      for (let i = 0; i < n; i++) part((i / n) * 6.283 + r() * 0.05, i % 3 === 2 ? 0.55 + r() * 0.1 : 0.9 + r() * 0.12, o.c, 0.85 + r() * 0.2);
      glitter(Math.round(n * 0.2));
    } else {
      const outer = Math.round(n * 0.64);
      const inner = n - outer;
      for (let i = 0; i < outer; i++) part((i / outer) * 6.283 + (r() - 0.5) * 0.08, 0.88 + r() * 0.17, o.c, 0.85 + r() * 0.2);
      for (let i = 0; i < inner; i++) part(((i + 0.5) / inner) * 6.283 + (r() - 0.5) * 0.15, 0.48 + r() * 0.17, o.c2 ?? o.c, 0.75 + r() * 0.2);
      glitter(Math.round(n * 0.14));
    }
    bursts.push({ t: o.t, x: o.x * W, y: burstY(o), R: o.R * R, k, g, droop, at: droopAt, life, ray, tail, size: width * (lite ? 0.85 : 1), parts, c: o.c, kind: o.kind, dim: o.kind === "far" ? 0.55 : o.kind === "ring" ? 0.75 : 1, weight: o.kind === "far" ? 0.3 : o.R });
  }

  function shot(t: number, x: number, y: number, Rk: number, n: number, kind: Shot["kind"], c: Paint, c2?: Paint) {
    const o: Shot = { t, x, y, R: Rk, n, kind, c, c2 };
    if (kind !== "far" && t > 1) {
      const dur = t > 2.4 ? 1.1 : 0.9;
      const px = x * W;
      rockets.push({ t: t - dur, dur, x0: px + (x < 0.5 ? 0.04 : -0.04) * W, y0: quay - 20, x: px, y: burstY(o), wob: r() * 7 });
    }
    add(o);
  }

  const { Gold, Red, Cream, Amber, Jade, Rose } = Paint;

  // act 1: the number bursts, and the great golden peony behind it
  const ys = digit.map((p) => p[1]);
  const scale = (numSize * 0.5) / Math.max(1, Math.max(0, ...ys) - Math.min(0, ...ys));
  bursts.push({
    t: 0, x: W / 2, y: numMid, R, k: 3, g: 0.35, droop: 0, at: 0, life: 1.3, ray: 0, tail: 0, size: 2, dim: 1, c: Cream, kind: "digit", weight: 0.4,
    parts: digit.map(([dx, dy]) => {
      const ox = dx * scale;
      const oy = dy * scale;
      const d = Math.hypot(ox, oy) || 1;
      const v = 0.35 + r() * 0.55;
      return { dx: (ox / d) * v, dy: (oy / d) * v, ox, oy, c: Cream, l: 1, ph: r() * 7 };
    }),
  });
  add({ t: 0, x: 0.5, y: 0.6, R: phone ? 1.03 : 1.08, n: 230, kind: "opener", c: Gold, c2: Cream });
  shot(2.0, 0.17, 0.5, 0.85, 130, "peony", Red, Gold);
  shot(2.6, 0.82, 0.48, 0.85, 130, "peony", Amber, Cream);
  // act 2: large near ones, small dim far ones between them
  shot(4.0, 0.73, 0.5, 1.05, 160, "peony", Cream, Rose);
  shot(4.6, 0.1, 0.66, 0.42, 60, "far", Red);
  shot(5.4, phone ? 0.42 : 0.34, 0.55, phone ? 0.95 : 1.15, 210, "mai", Gold);
  shot(6.3, 0.9, 0.6, 0.45, 60, "far", Jade);
  shot(7.0, 0.7, 0.42, 1.05, 90, "willow", Gold);
  shot(7.7, 0.14, 0.45, 0.45, 60, "far", Amber);
  shot(8.3, 0.27, 0.52, 0.85, 120, "peony", Red, Gold);
  shot(8.3, 0.27, 0.52, 1.18, 44, "ring", Jade, Cream);
  shot(9.5, 0.66, 0.6, 0.95, 150, "peony", Red, Gold);
  shot(10.3, phone ? 0.36 : 0.26, 0.5, phone ? 0.85 : 1.0, 180, "mai", Gold);
  shot(10.8, 0.88, 0.4, 0.45, 60, "far", Cream);
  shot(11.6, 0.6, 0.45, 1.1, 170, "peony", Amber, Red);
  shot(12.2, 0.1, 0.6, 0.45, 60, "far", Rose);
  // act 3: nine large starts, 0.34 s apart (never more than 3 in a second), across the whole width
  const finale: [number, number, number, Shot["kind"], Paint, Paint?][] = [
    [0.2, 0.52, 1.0, "peony", Gold, Red],
    [0.8, 0.5, 1.0, "peony", Gold, Cream],
    [0.48, 0.42, 1.1, "willow", Gold],
    [0.1, 0.64, 0.75, "peony", Red, Gold],
    [0.67, 0.62, 0.85, "mai", Gold],
    [0.34, 0.6, 0.85, "peony", Cream, Rose],
    [0.9, 0.56, 0.85, "willow", Gold],
    [0.56, 0.54, 1.05, "peony", Gold, Red],
    [0.22, 0.4, 1.0, "willow", Amber],
  ];
  finale.forEach(([x, y, Rk, kind, c, c2], i) => shot(13 + i * 0.34, x, y, Rk, kind === "willow" ? 70 : 100, kind, c, c2));
  const fill: [number, number, number, Paint][] = [[13.2, 0.62, 0.3, Red], [13.9, 0.04, 0.4, Jade], [14.5, 0.96, 0.7, Rose], [15.1, 0.42, 0.75, Cream], [15.6, 0.76, 0.3, Amber]];
  fill.forEach(([t, x, y, c]) => shot(t, x, y, 0.42, 50, "far", c));
  // afterwards: a few quiet ones at the sides, under the words on a phone
  for (let i = 0; i < 24; i++) shot(24 + i * 2.7, i % 2 ? 0.84 + r() * 0.08 : 0.08 + r() * 0.08, (phone ? 0.82 : 0.45) + r() * (phone ? 0.14 : 0.4), phone ? 0.3 : 0.45, 60, "far", [Gold, Red, Cream, Amber, Jade][i % 5]!);

  // reduced motion: few, large, composed; they keep off the words and the buttons
  const still: [number, number][] = [];
  const picture: [number, number, number, Shot["kind"], Paint, Paint | undefined, number][] = phone
    ? [[0.18, 1.02, 0.7, "mai", Gold, undefined, 1.0], [0.82, 1.04, 0.7, "peony", Red, Gold, 0.9]]
    : [[0.15, 0.58, 1.02, "mai", Gold, undefined, 1.0], [0.85, 0.6, 1.02, "peony", Red, Gold, 0.95], [0.31, 1.0, 0.7, "willow", Gold, undefined, 1.7], [0.7, 1.02, 0.65, "peony", Cream, Rose, 0.9]];
  picture.forEach(([x, y, Rk, kind, c, c2, age]) => {
    still.push([bursts.length, age]);
    add({ t: 999, x, y, R: Rk, n: 150, kind, c, c2 });
  });

  const sparks = textPoints.map(([x, y]): Spark => {
    const an = r() * Math.PI * 2;
    const d = (0.3 + r() * 0.8) * R;
    return { x: x + (r() - 0.5) * step * 0.7, y: y + (r() - 0.5) * step * 0.7, z: 0.7 + r() * 0.6, sx: x * 0.3 + Math.cos(an) * d, sy: y * 0.3 + Math.sin(an) * d, d: r() * 0.35, vx: (r() - 0.5) * 30, vy: r() * 26, ph: r() * 7 };
  });
  return { bursts, rockets, sparks, still };
}
