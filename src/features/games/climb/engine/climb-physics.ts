// Movement rules of the climbing game: no renderer, no DOM, so they can be tested and reused by a server check.
// Units are game pixels (1280 x 720 view). `h` is the height above the ground and grows upwards.

export type Platform = {
  x: number;
  h: number;
  /** Half of the width the player can stand on. */
  half: number;
  /** Horizontal shuttle around `x`. `tick`: moves in eight jerks per period, like a clock hand, and holds still between them. */
  move?: { range: number; period: number; tick?: boolean };
  /** Ice: speeding up, turning and stopping all take longer. */
  icy?: boolean;
  /** Springy: whoever lands on it is thrown up again. */
  bouncy?: boolean;
  /** Conveyor: carries whoever stands on it sideways, in pixels per second. */
  belt?: number;
  /** Spider web: a run is slow, and the first jump only tears the feet free. */
  sticky?: boolean;
};

export type ClimbInput = { left: boolean; right: boolean; jump: boolean };

export type Climber = {
  x: number;
  h: number;
  vx: number;
  vh: number;
  facing: 1 | -1;
  /** Index of the platform under the feet, or null in the air. */
  standingOn: number | null;
  /** Seconds left in which a jump still counts after leaving a platform. */
  coyote: number;
  /** Seconds left in which an early jump press is remembered. */
  buffered: number;
  jumpHeld: boolean;
  /** Jumps left in the air: a second press before landing. */
  airJumps: number;
  /** The feet are torn out of the web they stand in: the next jump lifts. */
  torn: boolean;
};

/** What the water around a climber does: `gravity` and `fall` scale the pull and the fastest fall; `lift` is the speed bubbles carry upwards at, instead of any pull; `jump` scales the speed of a jump or a bounce, when not the usual. */
export type Flow = { gravity: number; fall: number; lift: number; jump?: number };
export const STILL: Flow = { gravity: 1, fall: 1, lift: 0 };

/** `doubled`: the jump started in the air. `tore`: the jump only pulled the feet out of a web. */
export type StepEvents = { jumped: boolean; doubled: boolean; landed: boolean; bounced: boolean; tore: boolean };

export const CLIMB = {
  worldWidth: 2600,
  edge: 40,
  runSpeed: 470,
  groundAccel: 4300,
  /** On ice a full run slides on for about 85 px. */
  iceAccel: 1300,
  airAccel: 2900,
  gravity: 2600,
  jumpSpeed: 1080,
  /** The second jump, as a share of the first: together they clear two ledges, never three. */
  airJump: 0.8,
  /** A springy ledge throws this much harder than a jump: three ledges up. */
  bounce: 1.35,
  /** Releasing the button early keeps this share of the upward speed (short hop). */
  shortHop: 0.45,
  maxFall: 1500,
  coyote: 0.09,
  buffer: 0.12,
  /** The feet may overhang a ledge by this much. */
  footReach: 14,
  /** In a web a run is this share of the usual. */
  webRun: 0.45,
} as const;

export function createClimber(x: number): Climber {
  return { x, h: 0, vx: 0, vh: 0, facing: 1, standingOn: 0, coyote: 0, buffered: 0, jumpHeld: false, airJumps: 1, torn: false };
}

export function platformX(platform: Platform, time: number): number {
  if (!platform.move) return platform.x;
  const { range, period, tick } = platform.move;
  return platform.x + range * Math.sin((tick ? tickTurns(time / period) : time / period) * Math.PI * 2);
}

/** Turns of a ticking ledge: a quick eased jerk every eighth of a turn, then a still pause. */
function tickTurns(turns: number) {
  const step = Math.floor(turns * 8);
  const f = Math.min(1, (turns * 8 - step) / 0.25);
  return (step + f * f * (3 - 2 * f)) / 8;
}

function approach(value: number, target: number, amount: number) {
  return value < target ? Math.min(value + amount, target) : Math.max(value - amount, target);
}

const within = (x: number, platform: Platform, time: number) => Math.abs(x - platformX(platform, time)) <= platform.half + CLIMB.footReach;

/** Left and right swapped: what a dizzy climber's keys do. */
export const mirrored = (input: ClimbInput): ClimbInput => ({ ...input, left: input.right, right: input.left });

/** Advances the climber by `dt` seconds, from `time` to `time + dt`. Platforms are one-way: solid only from above, and only while `solid` says so. `push` is the wind, in pixels per second. */
export function stepClimber(climber: Climber, input: ClimbInput, platforms: readonly Platform[], time: number, dt: number, solid: (index: number) => boolean = () => true, push = 0, flow: Flow = STILL): StepEvents {
  const events: StepEvents = { jumped: false, doubled: false, landed: false, bounced: false, tore: false };
  const now = time + dt;
  const jumpSpeed = CLIMB.jumpSpeed * (flow.jump ?? 1);
  const direction = Number(input.right) - Number(input.left);
  if (direction !== 0) climber.facing = direction > 0 ? 1 : -1;

  const wasStanding = climber.standingOn !== null;
  const under = climber.standingOn === null ? null : platforms[climber.standingOn];
  if (!under?.sticky) climber.torn = false;
  climber.vx = approach(climber.vx, direction * CLIMB.runSpeed * (under?.sticky ? CLIMB.webRun : 1), (under ? (under.icy ? CLIMB.iceAccel : CLIMB.groundAccel) : CLIMB.airAccel) * dt);
  if (under) climber.x += platformX(under, now) - platformX(under, time) + (under.belt ?? 0) * dt;
  climber.x = Math.min(CLIMB.worldWidth - CLIMB.edge, Math.max(CLIMB.edge, climber.x + (climber.vx + push) * dt));

  climber.buffered = input.jump && !climber.jumpHeld ? CLIMB.buffer : Math.max(0, climber.buffered - dt);
  if (wasStanding) climber.airJumps = 1;
  climber.coyote = wasStanding ? CLIMB.coyote : Math.max(0, climber.coyote - dt);
  if (climber.buffered > 0 && under?.sticky && !climber.torn) {
    climber.torn = true;
    climber.buffered = 0;
    events.tore = true;
  } else if (climber.buffered > 0 && climber.coyote > 0) {
    climber.vh = jumpSpeed;
    climber.standingOn = null;
    climber.coyote = 0;
    climber.buffered = 0;
    events.jumped = true;
  } else if (climber.buffered > 0 && climber.airJumps > 0) {
    climber.vh = jumpSpeed * CLIMB.airJump;
    climber.airJumps -= 1;
    climber.buffered = 0;
    events.jumped = true;
    events.doubled = true;
  } else if (!input.jump && climber.jumpHeld && climber.vh > 0) {
    climber.vh *= CLIMB.shortHop;
  }
  climber.jumpHeld = input.jump;

  if (climber.standingOn !== null) {
    // Bubbles take a climber off the ledge.
    if (flow.lift === 0 && solid(climber.standingOn) && within(climber.x, platforms[climber.standingOn], now)) {
      // A ledge that sinks takes the feet down with it.
      climber.h = platforms[climber.standingOn].h;
      return events;
    }
    climber.standingOn = null;
  }

  // Trapezoid integration: the jump height does not depend on the frame rate.
  const before = climber.h;
  const vhAfter = flow.lift > 0 ? approach(climber.vh, flow.lift, CLIMB.gravity * dt) : Math.max(-CLIMB.maxFall * flow.fall, climber.vh - CLIMB.gravity * flow.gravity * dt);
  climber.h += ((climber.vh + vhAfter) / 2) * dt;
  climber.vh = vhAfter;
  if (climber.vh > 0) return events;

  let landing = -1;
  platforms.forEach((platform, index) => {
    const crossed = before >= platform.h && climber.h <= platform.h;
    if (crossed && solid(index) && within(climber.x, platform, now) && (landing < 0 || platform.h > platforms[landing].h)) landing = index;
  });
  if (landing < 0) return events;
  climber.h = platforms[landing].h;
  if (platforms[landing].bouncy) {
    climber.vh = jumpSpeed * CLIMB.bounce;
    climber.airJumps = 1;
    events.bounced = true;
  } else {
    climber.vh = 0;
    climber.standingOn = landing;
    events.landed = true;
  }
  return events;
}
