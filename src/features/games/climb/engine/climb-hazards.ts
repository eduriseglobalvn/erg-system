// Obstacles. Each one is a pure function of the clock, so a server or another player's screen can show the same thing.
import type { Climber } from "@/features/games/climb/engine/climb-physics";

type Spot = { x: number; h: number };

export type Hazard =
  | (Spot & { kind: "fence" })
  /** Shuttles between its spot and `to`. */
  | (Spot & { kind: "saw" | "boulder"; to: Spot; period: number })
  /** Drifts between its spot and `to`, and fades away and back on the way: it hurts only while it is all there. */
  | (Spot & { kind: "ghost"; to: Spot; period: number; phase?: number })
  /** Swings on a rope from its spot, `swing` radians to each side. */
  | (Spot & { kind: "log"; length: number; swing: number; period: number })
  /** Laser, fire or water that shoots straight up from the spot. */
  | (Spot & { kind: "beam"; phase?: number })
  /** Water that shoots up now and then: it takes no heart, it washes the climber off sideways. */
  | (Spot & { kind: "geyser"; phase?: number })
  /** A lightning rod: long calm, a crackle, then a short, wide strike. */
  | (Spot & { kind: "rod"; phase?: number })
  /** Snowman, statue... Only the ball hurts, not the one who throws it. */
  | (Spot & { kind: "thrower"; facing: 1 | -1; phase?: number })
  /** Hangs at its spot, shakes, falls `drop` pixels, then grows back. */
  | (Spot & { kind: "icicle"; drop: number; phase?: number })
  /** A mushroom that swells, then puffs a cloud. The cloud takes no heart: it swaps left and right for a while. */
  | (Spot & { kind: "spore"; phase?: number })
  /** Lightning: marks its spot on a ledge, then strikes down on it. */
  | (Spot & { kind: "bolt"; phase?: number })
  /** Hides at its spot, shakes, drops `drop` pixels on its thread, hangs there and climbs back. */
  | (Spot & { kind: "spider"; drop: number; phase?: number })
  /** A bubble of mud on a ledge: swells, then pops. Only the pop hurts. */
  | (Spot & { kind: "mud"; phase?: number });

export const BEAM = { off: 1.0, warn: 0.6, on: 0.9, foot: 36, length: 280, half: 10 } as const;
/** Everything that shoots straight up from its spot: seconds off, warning and on, and its size. */
export const JETS = {
  beam: BEAM,
  geyser: { off: 1.8, warn: 0.7, on: 1.3, foot: BEAM.foot, length: 320, half: 24 },
  rod: { off: 2.6, warn: 1, on: 0.35, foot: BEAM.foot, length: 520, half: 55 },
} as const;
type Jet = Extract<Hazard, { kind: keyof typeof JETS }>;
/** How hard a geyser throws the climber sideways and up. */
export const WASH = { push: 900, lift: 380 } as const;
export const THROWER = { period: 3.2, windUp: 1.2, ballSeconds: 2.4, handHeight: 150, speed: 430, lift: 260, gravity: 450 } as const;
export const ICICLE = { hang: 1.4, shake: 0.7, gone: 0.6, gravity: 1500, length: 92, half: 12 } as const;
/** `dizzy`: seconds the keys stay swapped. The cloud is a ball of `radius` whose centre floats `lift` above the mushroom. */
export const SPORE = { rest: 2.4, warn: 0.8, puff: 1.4, radius: 105, lift: 70, dizzy: 3 } as const;
/** The strike is a column of `length` above the spot: up to the top of the screen of a climber who stands there. */
export const BOLT = { rest: 2.4, warn: 0.8, strike: 0.3, length: 560, half: 22 } as const;
/** Seconds a spider hides, shakes, drops, hangs low and climbs back. Low, its middle is `over` the ledge: at the chest of whoever stands there. */
export const SPIDER = { hide: 1.6, warn: 0.6, drop: 0.3, low: 0.9, climb: 1.1, radius: 30, over: 45 } as const;
/** The pop is a ball of `radius` whose centre is `lift` above the ledge: a jump clears it. */
export const MUD = { rest: 2, swell: 1, pop: 0.35, radius: 62, lift: 28 } as const;
/** Seconds a ghost is all there, fades (out, and later back in) and is away. */
export const GHOST = { seen: 2.4, fade: 0.5, away: 1.3, radius: 34 } as const;
/** Seconds of calm, of warning and of blowing, and how fast a gust pushes: a run (470) still beats it. */
export const WIND = { calm: 3, warn: 1, gust: 2.5, push: 170 } as const;
const FENCE = { half: 46, height: 58 } as const;
const SAW_RADIUS = 38;
export const BALL_RADIUS = 22;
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

export function beamState(jet: Jet, time: number): "off" | "warn" | "on" {
  const { off, warn, on } = JETS[jet.kind];
  const t = cycle(time, off + warn + on, jet.phase);
  if (t < off) return "off";
  return t < off + warn ? "warn" : "on";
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

/** `h` is the middle of the spider. It hurts from the drop until it is back up. */
export function spiderAt(spider: Extract<Hazard, { kind: "spider" }>, time: number): { state: "hide" | "warn" | "drop" | "low" | "climb"; h: number } {
  const t = cycle(time, SPIDER.hide + SPIDER.warn + SPIDER.drop + SPIDER.low + SPIDER.climb, spider.phase) - SPIDER.hide - SPIDER.warn;
  if (t < 0) return { state: t < -SPIDER.warn ? "hide" : "warn", h: spider.h };
  if (t < SPIDER.drop) return { state: "drop", h: spider.h - spider.drop * (t / SPIDER.drop) ** 2 };
  const s = t - SPIDER.drop - SPIDER.low;
  return s < 0 ? { state: "low", h: spider.h - spider.drop } : { state: "climb", h: spider.h - spider.drop * (1 - s / SPIDER.climb) };
}

/** `size` is how far the bubble has swollen, from 0 to 1. */
export function mudAt(mud: Extract<Hazard, { kind: "mud" }>, time: number): { state: "rest" | "swell" | "pop"; size: number } {
  const t = cycle(time, MUD.rest + MUD.swell + MUD.pop, mud.phase) - MUD.rest;
  if (t < 0) return { state: "rest", size: 0 };
  return t < MUD.swell ? { state: "swell", size: t / MUD.swell } : { state: "pop", size: 1 };
}

/** How much of a ghost is there, from 0 to 1. */
export function ghostShown(ghost: Extract<Hazard, { kind: "ghost" }>, time: number): number {
  const t = cycle(time, GHOST.seen + GHOST.away + 2 * GHOST.fade, ghost.phase) - GHOST.seen;
  if (t < 0) return 1;
  if (t < GHOST.fade) return 1 - t / GHOST.fade;
  return Math.max(0, (t - GHOST.fade - GHOST.away) / GHOST.fade);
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
    case "geyser":
    case "rod": {
      const { half, foot, length } = JETS[hazard.kind];
      return beamState(hazard, time) === "on" && boxHits(climber, hazard.x, half, hazard.h + foot, hazard.h + length) ? hazard : null;
    }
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
    case "ghost": {
      const ghost = sawAt(hazard, time);
      return ghostShown(hazard, time) === 1 && ballHits(climber, ghost, GHOST.radius) ? ghost : null;
    }
    case "spider": {
      const { state, h } = spiderAt(hazard, time);
      return state !== "hide" && state !== "warn" && ballHits(climber, { x: hazard.x, h }, SPIDER.radius) ? hazard : null;
    }
    case "mud":
      return mudAt(hazard, time).state === "pop" && ballHits(climber, { x: hazard.x, h: hazard.h + MUD.lift }, MUD.radius) ? hazard : null;
  }
}

/** What a touch does: most obstacles take a heart, a spore cloud makes dizzy, a geyser washes off the ledge. */
export const hazardEffect = (hazard: Hazard): "hurt" | "dizzy" | "wash" => (hazard.kind === "spore" ? "dizzy" : hazard.kind === "geyser" ? "wash" : "hurt");

/** Seconds a cracked ledge still holds, and stays away. */
export type CrackTiming = { holds: number; gone: number };
const CRACK: CrackTiming = { holds: 0.7, gone: 3 };

/** State of a cracked ledge, by the seconds since somebody stepped on it. */
export function crackState(since: number | undefined, { holds, gone }: CrackTiming = CRACK): "whole" | "shaking" | "gone" {
  if (since === undefined || since >= holds + gone) return "whole";
  return since < holds ? "shaking" : "gone";
}

/** A ledge of the swamp sinks `speed` px a second under whoever stands on it and comes back at `rise`; `depth` down, it lets them through. */
export const SINK = { speed: 35, rise: 70, depth: 90 } as const;

/** How deep a sinking ledge is after `dt` more seconds, with or without somebody on it. */
export const sinkStep = (depth: number, loaded: boolean, dt: number) => (loaded ? Math.min(SINK.depth, depth + SINK.speed * dt) : Math.max(0, depth - SINK.rise * dt));

/** A pressure plate shoots an arrow along its row, `warn` seconds after the step: from `reach` px on one side to `reach` px on the other, at the chest of whoever stands there. It takes another step `rest` seconds after the arrow is gone. */
export const ARROW = { warn: 0.6, speed: 900, reach: 420, rest: 0.8, low: 34, high: 50, half: 34 } as const;

/** The arrow of a plate by the seconds since somebody stepped on it; `along` is how far it has flown. */
export function arrowAt(since: number | undefined): { state: "ready" | "warn" | "fly" | "rest"; along: number } {
  const flight = (2 * ARROW.reach) / ARROW.speed;
  if (since === undefined || since >= ARROW.warn + flight + ARROW.rest) return { state: "ready", along: 0 };
  if (since < ARROW.warn) return { state: "warn", along: 0 };
  return since < ARROW.warn + flight ? { state: "fly", along: (since - ARROW.warn) * ARROW.speed } : { state: "rest", along: 0 };
}

/** Where the arrow of the plate at `x` starts; it flies towards `side`. */
export const arrowFrom = (x: number, side: 1 | -1) => x - side * ARROW.reach;

/** Where the flying arrow of a plate hits the climber, or null. */
export function arrowHit(plate: Spot, side: 1 | -1, climber: Pick<Climber, "x" | "h">, since: number | undefined): Spot | null {
  const { state, along } = arrowAt(since);
  const x = arrowFrom(plate.x, side) + side * along;
  return state === "fly" && boxHits(climber, x, ARROW.half, plate.h + ARROW.low, plate.h + ARROW.high) ? { x, h: plate.h } : null;
}

/** Seconds a ledge of the haunted castle is solid, flickers (still solid) and is away. */
export const FADE = { solid: 2.2, flicker: 0.4, gone: 1.2 } as const;

export function fadeState(phase: number, time: number): "solid" | "flicker" | "gone" {
  const t = cycle(time, FADE.solid + FADE.flicker + FADE.gone, phase);
  if (t < FADE.solid) return "solid";
  return t < FADE.solid + FADE.flicker ? "flicker" : "gone";
}

/** Lava of the volcano map: it waits `grace` seconds under the ground, then rises `speed` px a second, never nearer than `below` to the summit. After a blow, a round or a launch it is at least `back` under the climber. */
export const LAVA = { grace: 8, speed: 18, start: -130, below: 260, back: 400 } as const;

/** Where the lava stood on the clock `at`; it rises from there. */
export type Lava = { h: number; at: number };

/** The lava of a stage that starts on this clock. */
export const lavaStart = (clock: number): Lava => ({ h: LAVA.start, at: clock + LAVA.grace });

/** Height of the lava on this clock, under a summit at height `summit`. */
export const lavaLevel = (lava: Lava, clock: number, summit: number) => Math.min(summit - LAVA.below, lava.h + LAVA.speed * Math.max(0, clock - lava.at));

/** The lava once it lets go of a climber who is at height `h` now: it goes on from where it is, or from `back` under them. What is left of the grace stays. */
export const lavaBack = (lava: Lava, clock: number, summit: number, h: number): Lava => ({ h: Math.min(lavaLevel(lava, clock, summit), h - LAVA.back), at: Math.max(lava.at, clock) });

/** In a dark cave the climber sees `radius` px around; a crystal widens that to `wide` within `grow` seconds, `seconds` after the touch it starts to shrink and `back` seconds later it is small again. */
export const LIGHT = { radius: 230, wide: 520, grow: 0.3, seconds: 5, back: 1.2 } as const;

/** How far the climber sees, by the seconds since a crystal was touched. */
export function lightRadius(since: number | undefined): number {
  if (since === undefined || since >= LIGHT.seconds + LIGHT.back) return LIGHT.radius;
  const share = since < LIGHT.grow ? since / LIGHT.grow : since < LIGHT.seconds ? 1 : 1 - (since - LIGHT.seconds) / LIGHT.back;
  // Eased at both ends: the dark does not jump.
  return LIGHT.radius + (LIGHT.wide - LIGHT.radius) * share * share * (3 - 2 * share);
}

/** A climber at this spot touches the heart or the crystal that floats at `spot`. */
export const touches = (climber: Pick<Climber, "x" | "h">, spot: Spot) => Math.hypot(climber.x - spot.x, climber.h + 60 - spot.h) <= 75;
