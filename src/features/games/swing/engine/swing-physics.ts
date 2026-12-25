// How the climber moves. Plain numbers, no drawing: the same steps give the same climb on every screen.
import type { Point, Surface } from "@/features/games/swing/engine/swing-map";

/** Seconds per step. The scene runs as many steps as the frame was long. */
export const STEP = 1 / 120;

export const BODY = {
  /** From the shoulder to the palm, arm stretched, in game pixels. */
  arm: 140,
  /** The shoulders, seen from the chest. */
  shoulder: { x: 36, h: 18 },
  gravity: 1500,
  /** Falling never gets faster than this, so the eye can follow. */
  maxFall: 1150,
} as const;

/** Pulling up is strong, pushing sideways is weak: a wide gap needs a swing. */
const MUSCLE = { lift: 2900, liftGain: 130, liftDamping: 17, side: 720, sideGain: 14, sideDamping: 1.1 } as const;
/** The chest never gets higher than this below the holding hand, as a share of the arm. */
const CHIN_UP = 0.1;
const HAND_SPEED = 1150;
/** In the air a press catches for this long; after that the hand must let go and press again. */
const CATCH_SECONDS = 0.3;
/** Seconds between two new grips, both hands together: clicking faster than this only makes you fall. */
const GRIP_REST = 0.35;
const ARRIVED = 6;
/** How near the tapped rock the hand grabs, and how long it stretches for a rock out of reach before it takes what it has. */
const TAP = { near: 14, wait: 0.6 };
const SLIP = { speed: 60, gain: 700 } as const;
const JUMP = { first: 560, second: 470, side: 300, /** Seconds of holding before the next jump. */ rest: 0.9, /** No catching right after the push. */ release: 0.12 } as const;
export const JUMPS = 2;

export type HandName = "left" | "right";
export type Hand = Point & { holds: boolean; /** Pressed now. */ down: boolean; /** Seconds since the press. */ pressed: number; slip: number };
export type Climber = Point & {
  vx: number;
  vh: number;
  left: Hand;
  right: Hand;
  jumpsLeft: number;
  /** Seconds of holding on since the last jump. */
  rested: number;
  /** Seconds until a hand may hold again after a jump. */
  flying: number;
  /** Seconds since a hand last took hold. */
  gripped: number;
};
/** `aim` is where the free hand wants to go, in world coordinates. */
export type SwingInput = { left: boolean; right: boolean; jump: boolean; aim: Point; /** A finger touched the rock at the aim: the hand grabs there, not on the way. */ tapped?: boolean };
export type SurfaceAt = (x: number, h: number) => Surface;

/** Where the chest would be if it hung right under this hand's own shoulder. */
const chestUnder = (point: Point, side: number): Point => ({ x: point.x - side * BODY.shoulder.x, h: point.h - BODY.shoulder.h });
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
export const isHolding = (climber: Climber) => climber.left.holds || climber.right.holds;

/** Hanging still with both hands around a point. */
export function hangAt(rest: Point, spread = 34): Climber {
  const hand = (x: number): Hand => ({ x, h: rest.h, holds: true, down: true, pressed: 0, slip: 0 });
  return { x: rest.x, h: rest.h - BODY.shoulder.h - BODY.arm * 0.8, vx: 0, vh: 0, left: hand(rest.x - spread), right: hand(rest.x + spread), jumpsLeft: JUMPS, rested: JUMP.rest, flying: 0, gripped: GRIP_REST };
}

function pressHand(hand: Hand, down: boolean): Hand {
  if (!down) return { ...hand, down, holds: false, slip: 0 };
  return { ...hand, down, pressed: hand.down ? hand.pressed + STEP : 0 };
}

/** The point the arms pull the chest to so that the free hand reaches the aim. */
function wantedChest(climber: Climber, aim: Point): Point {
  const held = [chestUnder(climber.left, -1), chestUnder(climber.right, 1)].filter((_, index) => (index === 0 ? climber.left : climber.right).holds);
  const x = held.reduce((sum, hand) => sum + hand.x, 0) / held.length;
  const lowest = Math.min(...held.map((hand) => hand.h));
  const highest = Math.max(...held.map((hand) => hand.h));
  if (held.length === 1) aim = chestUnder(aim, climber.left.holds ? 1 : -1);
  const across = Math.min(Math.abs(aim.x - climber.x), BODY.arm * 0.95);
  const below = Math.sqrt(BODY.arm ** 2 - across ** 2) * 0.96;
  const lean = held.length === 2 ? BODY.arm * 0.5 : BODY.arm;
  return { x: x + clamp(aim.x - x, -lean, lean), h: clamp(aim.h - below, highest - BODY.arm * 0.95, lowest - BODY.arm * CHIN_UP) };
}

/** Arms do not stretch: the chest stays in reach of the hand, and speed away from it is lost. */
function tether(climber: Climber, hand: Point) {
  const dx = climber.x - hand.x;
  const dh = climber.h - hand.h;
  const distance = Math.hypot(dx, dh);
  if (distance <= BODY.arm) return;
  const nx = dx / distance;
  const nh = dh / distance;
  climber.x = hand.x + nx * BODY.arm;
  climber.h = hand.h + nh * BODY.arm;
  const away = climber.vx * nx + climber.vh * nh;
  if (away <= 0) return;
  climber.vx -= away * nx;
  climber.vh -= away * nh;
}

/** Moves the free hand toward the aim; returns how far it still is from where it is going. */
function reach(climber: Climber, hand: Hand, aim: Point, side: number): number {
  // Both hands free: side by side, not on top of each other.
  const spread = isHolding(climber) ? 0 : side * 26;
  const from = { x: climber.x + side * BODY.shoulder.x, h: climber.h + BODY.shoulder.h };
  const dx = aim.x + spread - from.x;
  const dh = aim.h - from.h;
  const far = Math.max(1, Math.hypot(dx, dh) / BODY.arm);
  const toX = from.x + dx / far - hand.x;
  const toH = from.h + dh / far - hand.h;
  const step = Math.min(1, (HAND_SPEED * STEP) / Math.max(1e-6, Math.hypot(toX, toH)));
  hand.x += toX * step + climber.vx * STEP * (1 - step);
  hand.h += toH * step + climber.vh * STEP * (1 - step);
  return Math.hypot(toX, toH) * (1 - step);
}

/** One step of 1/120 second. Returns a new climber. */
export function stepClimber(before: Climber, input: SwingInput, surfaceAt: SurfaceAt): Climber {
  const climber: Climber = { ...before, left: pressHand(before.left, input.left), right: pressHand(before.right, input.right), flying: Math.max(0, before.flying - STEP), gripped: before.gripped + STEP };
  const hands = [climber.left, climber.right];

  // Letting go and jumping in the same moment still counts as a jump off the wall.
  const first = isHolding(before);
  if (input.jump && (first ? before.rested >= JUMP.rest : before.jumpsLeft === JUMPS - 1)) {
    climber.vh = first ? JUMP.first : JUMP.second;
    climber.vx = clamp(climber.vx + clamp((input.aim.x - climber.x) * 3, -JUMP.side, JUMP.side), -JUMP.side * 1.6, JUMP.side * 1.6);
    climber.jumpsLeft = first ? JUMPS - 1 : 0;
    climber.flying = JUMP.release;
    climber.rested = 0;
    // A button that is still down has to be pressed again to hold.
    for (const hand of hands) Object.assign(hand, { holds: false, pressed: CATCH_SECONDS });
  }

  for (const [index, hand] of hands.entries()) {
    const toGo = hand.holds ? 0 : reach(climber, hand, input.aim, index === 0 ? -1 : 1);
    const other = hands[1 - index];
    // Hanging by one hand after a tap, the other grabs the tapped rock, not the first one it passes on the way.
    const there = !input.tapped || Math.hypot(hand.x - input.aim.x, hand.h - input.aim.h) < TAP.near || (toGo < ARRIVED && hand.pressed > TAP.wait);
    const ready = hand.down && climber.flying === 0 && climber.gripped >= GRIP_REST && (other.holds ? there : hand.pressed < CATCH_SECONDS);
    const surface = hand.holds || ready ? surfaceAt(hand.x, hand.h) : null;
    if (!hand.holds && surface) {
      Object.assign(hand, { holds: true, slip: surface === "slick" ? SLIP.speed : 0 });
      climber.gripped = 0;
    } else if (hand.holds && surface === "slick") {
      hand.slip = Math.max(SLIP.speed, hand.slip) + SLIP.gain * STEP;
      hand.h -= hand.slip * STEP;
    } else if (hand.holds && !surface) Object.assign(hand, { holds: false, pressed: CATCH_SECONDS });
    else if (hand.holds) hand.slip = 0;
  }

  climber.vh -= BODY.gravity * STEP;
  const held = hands.filter((hand) => hand.holds);
  if (held.length) {
    const want = wantedChest(climber, input.aim);
    // A slipping hand carries nobody.
    const strength = held.some((hand) => hand.slip === 0) ? 1 : 0.15;
    const lift = clamp((want.h - climber.h) * MUSCLE.liftGain + BODY.gravity - climber.vh * MUSCLE.liftDamping, 0, MUSCLE.lift) * strength;
    climber.vh += lift * STEP;
    const middle = held.reduce((sum, hand) => sum + hand.x - (hand === climber.left ? -1 : 1) * BODY.shoulder.x, 0) / held.length;
    // Weight pulls back under the hands, also when the arms are bent.
    const weight = (-BODY.gravity * 0.9 * (climber.x - middle)) / BODY.arm;
    const push = clamp((want.x - climber.x) * MUSCLE.sideGain, -MUSCLE.side, MUSCLE.side);
    climber.vx += (weight + push - climber.vx * MUSCLE.sideDamping * held.length) * STEP;
    climber.rested += STEP;
    climber.jumpsLeft = JUMPS;
  } else climber.rested = 0;
  climber.vh = Math.max(-BODY.maxFall, climber.vh);
  climber.x += climber.vx * STEP;
  climber.h += climber.vh * STEP;
  for (const hand of held) tether(climber, chestUnder(hand, hand === climber.left ? -1 : 1));
  return climber;
}
