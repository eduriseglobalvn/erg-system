// Obstacles. Each one is a pure function of the clock, so a server or another player's screen can show the same thing.
import type { Climber } from "@/features/games/climb/engine/climb-physics";

type Spot = { x: number; h: number };

export type Hazard =
  | (Spot & { kind: "fence" })
  /** Shuttles between its spot and `to`. */
  | (Spot & { kind: "saw"; to: Spot; period: number })
  /** A beam that shoots straight up from the spot. */
  | (Spot & { kind: "laser"; phase?: number })
  /** Only the ball hurts, not the snowman. */
  | (Spot & { kind: "snowman"; facing: 1 | -1; phase?: number });

export const LASER = { off: 1.3, warn: 0.6, on: 0.9, foot: 36, length: 280, half: 10 } as const;
export const SNOWMAN = { period: 3.2, windUp: 0.6, ballSeconds: 2.4, handHeight: 150, speed: 430, lift: 260, gravity: 450 } as const;
const FENCE = { half: 46, height: 58 } as const;
const SAW_RADIUS = 38;
const BALL_RADIUS = 16;
const BODY = { half: 24, foot: 6, head: 108 } as const;

const cycle = (time: number, period: number, phase = 0) => (((time + phase) % period) + period) % period;

export function sawAt(saw: Extract<Hazard, { kind: "saw" }>, time: number): Spot {
  const t = (1 - Math.cos((time / saw.period) * Math.PI * 2)) / 2;
  return { x: saw.x + (saw.to.x - saw.x) * t, h: saw.h + (saw.to.h - saw.h) * t };
}

export function laserState(laser: Extract<Hazard, { kind: "laser" }>, time: number): "off" | "warn" | "on" {
  const t = cycle(time, LASER.off + LASER.warn + LASER.on, laser.phase);
  if (t < LASER.off) return "off";
  return t < LASER.off + LASER.warn ? "warn" : "on";
}

/** The snowman raises its arm for `windUp` seconds, then the ball is in the air. */
export function snowmanAt(snowman: Extract<Hazard, { kind: "snowman" }>, time: number): { armed: boolean; ball: Spot | null } {
  const t = cycle(time, SNOWMAN.period, snowman.phase) - SNOWMAN.windUp;
  if (t < 0) return { armed: true, ball: null };
  if (t > SNOWMAN.ballSeconds) return { armed: false, ball: null };
  return { armed: false, ball: { x: snowman.x + snowman.facing * SNOWMAN.speed * t, h: snowman.h + SNOWMAN.handHeight + SNOWMAN.lift * t - (SNOWMAN.gravity * t * t) / 2 } };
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
    case "saw": {
      const saw = sawAt(hazard, time);
      return ballHits(climber, saw, SAW_RADIUS) ? saw : null;
    }
    case "laser":
      return laserState(hazard, time) === "on" && boxHits(climber, hazard.x, LASER.half, hazard.h + LASER.foot, hazard.h + LASER.length) ? hazard : null;
    case "snowman": {
      const { ball } = snowmanAt(hazard, time);
      return ball && ballHits(climber, ball, BALL_RADIUS) ? ball : null;
    }
  }
}

const CRACK = { holds: 0.9, gone: 3 } as const;

/** State of a cracked ledge, by the seconds since somebody stepped on it. */
export function crackState(since: number | undefined): "whole" | "shaking" | "gone" {
  if (since === undefined || since >= CRACK.holds + CRACK.gone) return "whole";
  return since < CRACK.holds ? "shaking" : "gone";
}
