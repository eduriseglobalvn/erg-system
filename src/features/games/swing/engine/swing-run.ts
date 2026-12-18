// One climb up the endless cliff: hearts, falls and when the questions come. The question rules are those of the climbing game.
import { launchMeters, ROUND } from "@/features/games/climb/engine/climb-rounds";
import { PIXELS_PER_METER, type Cliff, type Point } from "@/features/games/swing/engine/swing-map";
import { hangAt, isHolding, STEP, stepClimber, type Climber, type SwingInput } from "@/features/games/swing/engine/swing-physics";

/** Why questions are asked; this game has no roped mate to pull. */
export type SwingRound = "START" | "HEARTS" | "FALL" | "QUICK";

/**
 * `question`: everything stands still until `finishRound`. `flight`: carried to the next place to hang.
 * `grab`: waits until the player holds a button again, so nobody falls because of a question. `done`: the room ended the run.
 */
export type Phase = "question" | "flight" | "grab" | "climb" | "done";

export type RunEvent = { type: "round"; kind: SwingRound } | { type: "splash" } | { type: "heart" };

/** Where a player who comes back into a room goes on from. */
export type SwingResume = { meters: number; hearts: number; round?: SwingRound };

const FLIGHT_SECONDS = 1.1;
/** Both hands around the last hold: close enough together that both are on it. */
const RESCUE_SPREAD = 8;

const meters = (h: number) => h / PIXELS_PER_METER;

export class SwingRun {
  climber: Climber;
  phase: Phase = "question";
  round: SwingRound | null = "START";
  hearts: number = ROUND.hearts;
  shield = false;
  /** Seconds of climbing, without questions and flights. */
  clock = 0;
  /** The highest meters reached. */
  best = 0;

  private quickAt: number = ROUND.quickEvery;
  /** The last hold that carried the climber: falls are measured from here and rescues end here. */
  private lastHold: Point;
  private flight: { from: Point; to: Climber; elapsed: number } | null = null;
  private events: RunEvent[] = [{ type: "round", kind: "START" }];

  readonly cliff: Cliff;

  /** `resume`: back in a room already under way, on the highest rest not above the old height; any open round comes back from the room. */
  constructor(cliff: Cliff, resume?: SwingResume) {
    this.cliff = cliff;
    const from = resume ? this.restBelow(resume.meters * PIXELS_PER_METER) : this.start;
    this.lastHold = from;
    this.climber = hangAt(from);
    if (!resume) return;
    this.hearts = resume.round === "HEARTS" ? 0 : Math.max(1, resume.hearts);
    this.best = resume.meters;
    this.phase = "grab";
    this.round = null;
    this.events = [];
    if (resume.round) this.ask(resume.round);
  }

  private get start(): Point {
    return this.cliff.restsUpTo(0)[0];
  }

  /** What happened since the last call. */
  takeEvents(): RunEvent[] {
    const taken = this.events;
    this.events = [];
    return taken;
  }

  get meters(): number {
    const { climber } = this;
    const held = [climber.left, climber.right].filter((hand) => hand.holds).map((hand) => hand.h);
    return Math.max(0, meters(held.length ? Math.max(...held) : climber.h));
  }

  /** Seconds until the next quick round while it is announced. */
  get quickIn(): number | null {
    const left = Math.ceil(this.quickAt - this.clock);
    return this.phase === "climb" && left <= ROUND.quickWarning ? Math.max(0, left) : null;
  }

  step(input: SwingInput) {
    if (this.phase === "done") return;
    if (this.phase === "flight") this.fly();
    else if (this.phase === "grab" && (input.left || input.right)) this.phase = "climb";
    if (this.phase === "climb") this.climb(input);
  }

  /** The player looked away (another window, a call): hang on where the climber is until they are back. */
  hangOn() {
    if (this.phase !== "climb" || !isHolding(this.climber)) return;
    this.climber = this.rescue();
    this.phase = "grab";
  }

  /** The room is over: nothing moves any more. */
  end() {
    this.phase = "done";
    this.round = null;
  }

  /** Pays the open round out. Returns the height of the place the climber goes on from, in meters. */
  finishRound(correct: number): number {
    const kind = this.round;
    if (!kind) return this.meters;
    const right = Math.min(ROUND.questions, Math.max(0, correct));
    this.round = null;
    if (right === ROUND.questions) this.shield = true;
    if (kind === "START") return this.launch(hangAt(this.restNear(launchMeters(kind, right, 0))));
    if (kind === "QUICK") {
      // Nothing won: on from the same hold.
      return this.launch(right > 0 ? hangAt(this.restAbove(launchMeters(kind, right, meters(this.lastHold.h)))) : this.rescue());
    }
    if (kind === "HEARTS") {
      this.hearts = Math.max(1, right);
      return this.launch(right > 0 ? this.rescue() : hangAt(this.restBelow(Math.max(0, meters(this.lastHold.h) - ROUND.heartsDrop) * PIXELS_PER_METER)));
    }
    return this.launch(right > 0 ? this.rescue() : hangAt(this.restBelow(this.climber.h)));
  }

  private rescue(): Climber {
    return hangAt(this.lastHold, RESCUE_SPREAD);
  }

  /** The rest closest to `target` meters; the cliff is built far enough above it first. */
  private restNear(target: number): Point {
    const rests = this.cliff.restsUpTo((target + 20) * PIXELS_PER_METER);
    return rests.reduce((best, rest) => (Math.abs(meters(rest.h) - target) < Math.abs(meters(best.h) - target) ? rest : best));
  }

  /** The highest rest above the last hold and at most `target` meters up; the lowest one above it when none is that close. */
  private restAbove(target: number): Point {
    const above = this.cliff.restsUpTo((target + 20) * PIXELS_PER_METER).filter((rest) => rest.h > this.lastHold.h);
    return above.findLast((rest) => meters(rest.h) <= target) ?? above[0];
  }

  private restBelow(h: number): Point {
    return this.cliff.restsUpTo(h).findLast((rest) => rest.h <= h) ?? this.start;
  }

  private launch(to: Climber): number {
    this.flight = { from: { x: this.climber.x, h: this.climber.h }, to, elapsed: 0 };
    this.lastHold = { x: (to.left.x + to.right.x) / 2, h: to.left.h };
    this.phase = "flight";
    return meters(to.left.h);
  }

  private fly() {
    const { flight } = this;
    if (!flight) return;
    flight.elapsed += STEP;
    const t = Math.min(1, flight.elapsed / FLIGHT_SECONDS);
    const eased = t * t * (3 - 2 * t);
    const { from, to } = flight;
    const x = from.x + (to.x - from.x) * eased;
    const h = from.h + (to.h - from.h) * eased;
    this.climber = { ...to, x, h, vx: (to.x - from.x) / FLIGHT_SECONDS, vh: (to.h - from.h) / FLIGHT_SECONDS, left: { ...to.left, x: to.left.x + x - to.x, h: to.left.h + h - to.h, holds: false }, right: { ...to.right, x: to.right.x + x - to.x, h: to.right.h + h - to.h, holds: false } };
    if (t < 1) return;
    this.climber = to;
    this.flight = null;
    this.phase = "grab";
  }

  private climb(input: SwingInput) {
    this.clock += STEP;
    this.climber = stepClimber(this.climber, input, this.cliff.surfaceAt);
    const { climber } = this;
    const hold = [climber.left, climber.right].filter((hand) => hand.holds && hand.slip === 0).sort((a, b) => b.h - a.h)[0];
    if (hold) {
      this.lastHold = { x: hold.x, h: hold.h };
      this.best = Math.max(this.best, meters(hold.h));
      if (this.clock >= this.quickAt) {
        this.quickAt = this.clock + ROUND.quickEvery;
        this.ask("QUICK");
      }
      return;
    }
    if (isHolding(climber)) return;
    if (meters(this.lastHold.h - climber.h) > ROUND.deepFall) this.fall();
    else if (climber.h < 0) {
      this.events.push({ type: "splash" });
      this.launch(hangAt(this.start));
    }
  }

  private fall() {
    if (this.shield) this.shield = false;
    else {
      this.hearts -= 1;
      this.events.push({ type: "heart" });
    }
    this.ask(this.hearts > 0 ? "FALL" : "HEARTS");
  }

  private ask(kind: SwingRound) {
    this.round = kind;
    this.phase = "question";
    this.events.push({ type: "round", kind });
  }
}
