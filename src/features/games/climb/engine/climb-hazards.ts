// Obstacles. Each one is a pure function of the clock, so a server or another player's screen can show the same thing.
import type { Climber } from "@/features/games/climb/engine/climb-physics";

type Spot = { x: number; h: number };

export type Hazard =
  | (Spot & { kind: "fence" })
  /** Shuttles between its spot and `to`. */
  | (Spot & { kind: "saw" | "boulder"; to: Spot; period: number })
  /** Swings on a rope from its spot, `swing` radians to each side. */
  | (Spot & { kind: "log"; length: number; swing: number; period: number })
  /** Laser, fire or water that shoots straight up from the spot. */
  | (Spot & { kind: "beam"; phase?: number })
  /** Snowman, statue... Only the ball hurts, not the one who throws it. */
  | (Spot & { kind: "thrower"; facing: 1 | -1; phase?: number })
  /** Hangs at its spot, shakes, falls `drop` pixels, then grows back. */
  | (Spot & { kind: "icicle"; drop: number; phase?: number })
  /** A mushroom that swells, then puffs a cloud. The cloud takes no heart: it swaps left and right for a while. */
  | (Spot & { kind: "spore"; phase?: number })
  /** Lightning: marks its spot on a ledge, then strikes down on it. */
  | (Spot & { kind: "bolt"; phase?: number });

export const BEAM = { off: 1.0, warn: 0.6, on: 0.9, foot: 36, length: 280, half: 10 } as const;
export const THROWER = { period: 2.6, windUp: 0.6, ballSeconds: 2.4, handHeight: 150, speed: 430, lift: 260, gravity: 450 } as const;
export const ICICLE = { hang: 1.4, shake: 0.7, gone: 0.6, gravity: 1500, length: 92, half: 12 } as const;
/** `dizzy`: seconds the keys stay swapped. The cloud is a ball of `radius` whose centre floats `lift` above the mushroom. */
export const SPORE = { rest: 2.4, warn: 0.8, puff: 1.4, radius: 105, lift: 70, dizzy: 3 } as const;
/** The strike is a column of `length` above the spot: up to the top of the screen of a climber who stands there. */
export const BOLT = { rest: 2.4, warn: 0.8, strike: 0.3, length: 560, half: 22 } as const;
/** Seconds of calm, of warning and of blowing, and how fast a gust pushes: a run (470) still beats it. */
export const WIND = { calm: 3, warn: 1, gust: 2.5, push: 170 } as const;
const FENCE = { half: 46, height: 58 } as const;
const SAW_RADIUS = 38;
const BALL_RADIUS = 16;
const BODY = { half: 17, foot: 5, head: 78 } as const;

const cycle = (time: number, period: number, phase = 0) => (((time + phase) % period) + period) % period;

export function sawAt(saw: Extract<Hazard, { to: Spot }>, time: number): Spot {
  const t = (1 - Math.cos((time / saw.period) * Math.PI * 2)) / 2;
  return { x: saw.x + (saw.to.x - saw.x) * t, h: saw.h + (saw.to.h - saw.h) * t };
}

export function logAt(log: Extract<Hazard, { kind: "log" }>, time: number): Spot & { angle: number } {
  const angle = log.swing * Math.sin((time / log.period) * Math.PI * 2);
  return { x: log.x + Math.sin(angle) * log.length, h: log.h - Math.cos(angle) * log.length, angle };
}

export function beamState(beam: Extract<Hazard, { kind: "beam" }>, time: number): "off" | "warn" | "on" {
  const t = cycle(time, BEAM.off + BEAM.warn + BEAM.on, beam.phase);
  if (t < BEAM.off) return "off";
  return t < BEAM.off + BEAM.warn ? "warn" : "on";
}

/** Takes aim for `windUp` seconds, then the ball is in the air. */
export function throwerAt(thrower: Extract<Hazard, { kind: "thrower" }>, time: number): { armed: boolean; ball: Spot | null } {
  const t = cycle(time, THROWER.period, thrower.phase) - THROWER.windUp;
  if (t < 0) return { armed: true, ball: null };
  if (t > THROWER.ballSeconds) return { armed: false, ball: null };
  return { armed: false, ball: { x: thrower.x + thrower.facing * THROWER.speed * t, h: thrower.h + THROWER.handHeight + THROWER.lift * t - (THROWER.gravity * t * t) / 2 } };
}

/** `h` is the top of the icicle. Only a falling one hurts. */
export function icicleAt(icicle: Extract<Hazard, { kind: "icicle" }>, time: number): { state: "hang" | "shake" | "fall" | "gone"; h: number } {
  const fall = Math.sqrt((2 * icicle.drop) / ICICLE.gravity);
  const t = cycle(time, ICICLE.hang + ICICLE.shake + fall + ICICLE.gone, icicle.phase);
  if (t < ICICLE.hang + ICICLE.shake) return { state: t < ICICLE.hang ? "hang" : "shake", h: icicle.h };
  const s = t - ICICLE.hang - ICICLE.shake;
  return s < fall ? { state: "fall", h: icicle.h - (ICICLE.gravity * s * s) / 2 } : { state: "gone", h: icicle.h };
}

export function sporeState(spore: Extract<Hazard, { kind: "spore" }>, time: number): "rest" | "warn" | "puff" {
  const t = cycle(time, SPORE.rest + SPORE.warn + SPORE.puff, spore.phase);
  if (t < SPORE.rest) return "rest";
  return t < SPORE.rest + SPORE.warn ? "warn" : "puff";
}

export function boltState(bolt: Extract<Hazard, { kind: "bolt" }>, time: number): "rest" | "warn" | "strike" {
  const t = cycle(time, BOLT.rest + BOLT.warn + BOLT.strike, bolt.phase);
  if (t < BOLT.rest) return "rest";
  return t < BOLT.rest + BOLT.warn ? "warn" : "strike";
}

/** The wind of a stormy map: calm, a warning, a gust, and the next gust blows the other way. `side` is where the coming or blowing gust goes. */
export function windAt(time: number): { state: "calm" | "warn" | "gust"; side: 1 | -1 } {
  const period = WIND.calm + WIND.warn + WIND.gust;
  const t = cycle(time, period);
  const side = Math.floor(time / period) % 2 === 0 ? 1 : -1;
  if (t < WIND.calm) return { state: "calm", side };
  return { state: t < WIND.calm + WIND.warn ? "warn" : "gust", side };
}

/** Pixels per second the wind pushes a climber sideways right now. */
export function windPush(time: number): number {
  const { state, side } = windAt(time);
  return state === "gust" ? side * WIND.push : 0;
}

const FENCE_CLEAR = FENCE.half + BODY.half + 6;

/** `x` moved out of a fence that stands at height `h`, to the nearer side: nobody lands or stays inside one. */
export function outOfFences(x: number, h: number, hazards: readonly Hazard[]): number {
  for (const hazard of hazards) {
    if (hazard.kind === "fence" && hazard.h === h && Math.abs(x - hazard.x) < FENCE_CLEAR) return hazard.x + (x < hazard.x ? -FENCE_CLEAR : FENCE_CLEAR);
  }
  return x;
}

const boxHits = (climber: Pick<Climber, "x" | "h">, x: number, half: number, low: number, high: number) =>
  Math.abs(climber.x - x) < half + BODY.half && climber.h + BODY.foot < high && climber.h + BODY.head > low;

function ballHits(climber: Pick<Climber, "x" | "h">, ball: Spot, radius: number) {
  const dx = Math.max(0, Math.abs(ball.x - climber.x) - BODY.half);
  const dh = ball.h - Math.min(climber.h + BODY.head, Math.max(climber.h + BODY.foot, ball.h));
  return dx * dx + dh * dh < radius * radius;
}

/** Snow under a ledge of the snow map. Loads hang `every` px apart, `top` under the ledge; a head that bumps the ledge from below shakes the nearest one loose: it falls `drop` px and is back `back` seconds after the bump. */
export const SNOW = { shake: 0.35, gravity: 1500, drop: 300, back: 4, every: 70, half: 26, top: 16, height: 44 } as const;

/** A snow load by the seconds since a head bumped it; `fall` is how far it has dropped. */
export function snowLoad(since: number | undefined): { state: "hang" | "shake" | "fall" | "gone"; fall: number } {
  if (since === undefined || since >= SNOW.back) return { state: "hang", fall: 0 };
  if (since < SNOW.shake) return { state: "shake", fall: 0 };
  const fall = (SNOW.gravity * (since - SNOW.shake) ** 2) / 2;
  return fall < SNOW.drop ? { state: "fall", fall } : { state: "gone", fall: 0 };
}

/** Where the loads hang under a ledge. */
export function snowSpots(ledge: { x: number; half: number }): number[] {
  const count = Math.floor((2 * ledge.half) / SNOW.every);
  return Array.from({ length: count }, (_, i) => ledge.x + (i - (count - 1) / 2) * SNOW.every);
}

/** The head went up through the underside of the ledge while the feet rose from `before` to `after`. */
export const headBumps = (ledge: { x: number; h: number; half: number }, x: number, before: number, after: number) =>
  Math.abs(x - ledge.x) <= ledge.half && before + BODY.head < ledge.h && after + BODY.head >= ledge.h;

/** The load that hangs at `x` under a ledge at height `h` is falling and lands on the climber. */
export function snowHits(climber: Pick<Climber, "x" | "h">, x: number, h: number, since: number | undefined): boolean {
  const load = snowLoad(since);
  const top = h - SNOW.top - load.fall;
  return load.state === "fall" && boxHits(climber, x, SNOW.half, top - SNOW.height, top);
}

/** Where the blow comes from, or null when nothing touches the climber. */
export function hazardHit(hazard: Hazard, climber: Pick<Climber, "x" | "h">, time: number): { x: number } | null {
  switch (hazard.kind) {
    case "fence":
      return boxHits(climber, hazard.x, FENCE.half, hazard.h, hazard.h + FENCE.height) ? hazard : null;
    case "saw":
    case "boulder": {
      const saw = sawAt(hazard, time);
      return ballHits(climber, saw, SAW_RADIUS) ? saw : null;
    }
    case "log": {
      const log = logAt(hazard, time);
      return ballHits(climber, log, SAW_RADIUS) ? log : null;
    }
    case "beam":
      return beamState(hazard, time) === "on" && boxHits(climber, hazard.x, BEAM.half, hazard.h + BEAM.foot, hazard.h + BEAM.length) ? hazard : null;
    case "thrower": {
      const { ball } = throwerAt(hazard, time);
      return ball && ballHits(climber, ball, BALL_RADIUS) ? ball : null;
    }
    case "icicle": {
      const now = icicleAt(hazard, time);
      return now.state === "fall" && boxHits(climber, hazard.x, ICICLE.half, now.h - ICICLE.length, now.h) ? hazard : null;
    }
    case "spore":
      return sporeState(hazard, time) === "puff" && ballHits(climber, { x: hazard.x, h: hazard.h + SPORE.lift }, SPORE.radius) ? hazard : null;
    case "bolt":
      return boltState(hazard, time) === "strike" && boxHits(climber, hazard.x, BOLT.half, hazard.h, hazard.h + BOLT.length) ? hazard : null;
  }
}

/** What a touch does: most obstacles take a heart, a spore cloud makes dizzy. */
export const hazardEffect = (hazard: Hazard): "hurt" | "dizzy" => (hazard.kind === "spore" ? "dizzy" : "hurt");

/** Seconds a cracked ledge still holds, and stays away. */
export type CrackTiming = { holds: number; gone: number };
const CRACK: CrackTiming = { holds: 0.7, gone: 3 };

/** State of a cracked ledge, by the seconds since somebody stepped on it. */
export function crackState(since: number | undefined, { holds, gone }: CrackTiming = CRACK): "whole" | "shaking" | "gone" {
  if (since === undefined || since >= holds + gone) return "whole";
  return since < holds ? "shaking" : "gone";
}
