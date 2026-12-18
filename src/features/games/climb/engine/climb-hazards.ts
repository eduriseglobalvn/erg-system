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
  | (Spot & { kind: "icicle"; drop: number; phase?: number });

export const BEAM = { off: 1.0, warn: 0.6, on: 0.9, foot: 36, length: 280, half: 10 } as const;
export const THROWER = { period: 2.6, windUp: 0.6, ballSeconds: 2.4, handHeight: 150, speed: 430, lift: 260, gravity: 450 } as const;
export const ICICLE = { hang: 1.4, shake: 0.7, gone: 0.6, gravity: 1500, length: 92, half: 12 } as const;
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
  }
}

const CRACK = { holds: 0.7, gone: 3 } as const;

/** State of a cracked ledge, by the seconds since somebody stepped on it. */
export function crackState(since: number | undefined): "whole" | "shaking" | "gone" {
  if (since === undefined || since >= CRACK.holds + CRACK.gone) return "whole";
  return since < CRACK.holds ? "shaking" : "gone";
}
