/* The moving light: the trails that fade on one canvas, and what heads.ts draws sharp over them. */
import { EVE_SPARKS, eveInk } from "@/themes/erg-seasonal-new-year-eve";

import { at, clamp, keepRatio, Paint, skipped, TEXT_FALL, TEXT_IN, type Burst, type Part, type Point, type Rocket, type Show } from "./show";
import type { Stage } from "./stage";

export type Sky = {
  stage: Stage;
  show: Show;
  dpr: number;
  trails: CanvasRenderingContext2D;
  top: CanvasRenderingContext2D;
  water: CanvasRenderingContext2D;
  words: { canvas: HTMLCanvasElement; w: number; h: number; step: number };
  /** Fireworks stay above this line. */
  roof: [number, number][];
  keep: number;
  quality: number;
  fade: number;
};

/** One soft dot per colour, drawn once. */
export function makeSprites() {
  return EVE_SPARKS.map((colour) => {
    const s = document.createElement("canvas");
    s.width = s.height = 48;
    const x = s.getContext("2d")!;
    const g = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, eveInk.sparkCore);
    g.addColorStop(0.14, colour);
    g.addColorStop(0.36, `${colour}66`);
    g.addColorStop(1, `${colour}00`);
    x.fillStyle = g;
    x.fillRect(0, 0, 48, 48);
    return s;
  });
}
let sprites: HTMLCanvasElement[] | null = null;

// strokes of one colour and strength are drawn in one path
const buckets: number[][] = Array.from({ length: 8 * 4 }, () => []);

export function push(colour: number, alpha: number, p0: Point, p1: Point) {
  if (alpha < 0.12) return;
  buckets[colour * 4 + clamp(Math.ceil(alpha * 4) - 1, 0, 3)]!.push(p0[0], p0[1], p1[0], p1[1]);
}

export function strokeBuckets(x: CanvasRenderingContext2D, width: number, alpha: number) {
  buckets.forEach((a, key) => {
    if (!a.length) return;
    x.strokeStyle = EVE_SPARKS[key >> 2]!;
    x.globalAlpha = (alpha * ((key & 3) + 1)) / 4;
    x.lineWidth = width;
    x.beginPath();
    for (let i = 0; i < a.length; i += 4) {
      x.moveTo(a[i]!, a[i + 1]!);
      x.lineTo(a[i + 2]!, a[i + 3]!);
    }
    x.stroke();
    a.length = 0;
  });
}

export function dot(x: CanvasRenderingContext2D, colour: number, px: number, py: number, size: number, alpha: number) {
  x.globalAlpha = clamp(alpha, 0, 1);
  x.drawImage((sprites ??= makeSprites())[colour]!, px - size / 2, py - size / 2, size, size);
}

export function clipSky(x: CanvasRenderingContext2D, { stage, roof }: Sky) {
  x.beginPath();
  x.moveTo(-5, -5);
  x.lineTo(stage.w + 5, -5);
  x.lineTo(stage.w + 5, roof[roof.length - 1]![1]);
  for (let i = roof.length - 1; i >= 0; i--) x.lineTo(roof[i]![0], roof[i]![1]);
  x.lineTo(-5, roof[0]![1]);
  x.closePath();
  x.clip();
}

export const colourOf = (b: Burst, p: Part, u: number, age: number): number => (age < 0.12 ? Paint.White : u < 0.72 ? p.c : b.kind === "willow" || b.kind === "mai" || b.kind === "opener" ? Paint.Amber : Paint.Ember);
export const fadeOf = (u: number) => (u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45);
/** While the year is held, the finale steps back. */
export const behindText = (t: number, ages?: Ages) => (ages ? 1 : 1 - 0.8 * clamp((t - TEXT_IN + 0.2) / 0.8, 0, 1) * clamp((TEXT_FALL + 0.6 - t) / 0.6, 0, 1));

/** Reduced motion: fixed ages per burst instead of the clock. */
export type Ages = (number | null)[];

export function alive(sky: Sky, t: number, ages?: Ages) {
  const list: [Burst, number][] = [];
  sky.show.bursts.forEach((b, i) => {
    const age = ages ? ages[i] : t - b.t;
    if (age != null && age >= 0 && age < b.life * 1.3) list.push([b, age]);
  });
  return list;
}

export const rocketAt = (ro: Rocket, s: number): Point => {
  const u = clamp(s / ro.dur, 0, 1);
  const e = 1 - (1 - u) * (1 - u);
  return [ro.x0 + (ro.x - ro.x0) * u + Math.sin(s * 24 + ro.wob) * 1.2, ro.y0 + (ro.y - ro.y0) * e];
};
export const rising = (sky: Sky, t: number) => sky.show.rockets.filter((ro) => t >= ro.t && t - ro.t <= ro.dur);

/** One time step of the trail canvas: old light fades (about 0.9 s), every spark draws the stretch it just flew. */
export function trail(sky: Sky, t: number, dt: number, ages?: Ages) {
  const x = sky.trails;
  const { w, h, phone } = sky.stage;
  const list = alive(sky, t, ages);
  x.setTransform(sky.dpr, 0, 0, sky.dpr, 0, 0);
  sky.fade += dt;
  // in steps: tiny per-frame alphas never reach zero in 8 bits
  if (sky.fade >= 0.05) {
    x.globalCompositeOperation = "destination-out";
    x.globalAlpha = 1 - Math.pow(0.015, sky.fade / 0.9);
    x.fillRect(0, 0, w, h);
    sky.fade = 0;
  }
  sky.keep = keepRatio(list.reduce((n, [b]) => n + b.parts.length, 0), phone, sky.quality);
  x.save();
  clipSky(x, sky);
  x.globalCompositeOperation = "lighter";
  x.lineCap = "round";
  const dim = behindText(t, ages);
  for (const [b, age] of list) {
    const step = Math.min(dt, age);
    b.parts.forEach((p, i) => {
      const u = age / (b.life * p.l);
      if (p.g || u >= 1 || skipped(i, sky.keep)) return;
      const p0 = at(b, p, age - step);
      const p1 = at(b, p, age);
      // a resting spark would pile light up into a lamp dot
      const moved = Math.abs(p1[0] - p0[0]) + Math.abs(p1[1] - p0[1]);
      push(colourOf(b, p, u, age), fadeOf(u) * clamp(moved / (dt * 90), 0.25, 1), p0, p1);
    });
    strokeBuckets(x, b.size * (1.5 - 0.8 * Math.min(1, age / b.life)), b.dim * dim);
  }
  if (!ages) {
    for (const ro of rising(sky, t)) {
      push(Paint.Amber, 1, rocketAt(ro, t - ro.t - dt), rocketAt(ro, t - ro.t));
      strokeBuckets(x, phone ? 1.6 : 2.2, 0.9);
    }
  }
  x.restore();
}

