// Draws the climb with Phaser. Knows nothing about React or the LMS: data in through the config, events out through callbacks.
import * as Phaser from "phaser";

import { BEAM, beamState, crackState, hazardHit, logAt, sawAt, throwerAt, type Hazard } from "@/features/games/climb/engine/climb-hazards";
import { PIXELS_PER_METER, type ClimbMap, type LevelPlatform } from "@/features/games/climb/engine/climb-level";
import { addKnight, ART_SCALE, BODY_SCALE, poseKnight } from "@/features/games/climb/engine/climb-knight";
import { ClimbMate } from "@/features/games/climb/engine/climb-mate";
import { createClimber, platformX, stepClimber, type ClimbInput, type Climber } from "@/features/games/climb/engine/climb-physics";
import { landingLedge, launchMeters, ROUND, type RoundKind } from "@/features/games/climb/engine/climb-rounds";
import { ROPE, ropeCatches, ropeCeiling, type MateState, type RopeLink, type RopeMessage } from "@/features/games/climb/engine/climb-rope";
import { artUrl, SKINS } from "@/features/games/climb/engine/climb-skins";

export const VIEW = { width: 1280, height: 720 } as const;

export type ClimbEvents = {
  onReady: () => void;
  onHeight: (meters: number) => void;
  onFinish: (seconds: number) => void;
  /** The climb is on hold until `finishRound` is called with the number of right answers. */
  onRound: (kind: RoundKind) => void;
  /** Seconds until the next QUICK round while it is announced, otherwise null. */
  onQuickIn: (seconds: number | null) => void;
  onHearts: (hearts: number, shield: boolean) => void;
  /** Roped mode: what the player should know about the rope right now. */
  onRope?: (notice: RopeNotice | null) => void;
};

export type RopeNotice = "waitStart" | "waitTop" | "taut" | "hanging" | "pull" | "carried" | "carrying";

type Action = keyof ClimbInput | "pull";
/** Which keys move this climber: two players can share one keyboard. */
const KEYS: Record<"all" | "wasd" | "arrows", Record<Action, string[]>> = {
  all: { left: ["LEFT", "A"], right: ["RIGHT", "D"], jump: ["SPACE", "UP", "W"], pull: ["DOWN", "S"] },
  wasd: { left: ["A"], right: ["D"], jump: ["W", "SPACE"], pull: ["S"] },
  arrows: { left: ["LEFT"], right: ["RIGHT"], jump: ["UP"], pull: ["DOWN"] },
};

/** `player` 2 wears red. `rope` ties this climber to the one on the other screen. */
export type ClimbSetup = { player?: 1 | 2; keys?: keyof typeof KEYS; rope?: RopeLink };

/** The player is carried by a launch instead of by the movement rules: first into the catapult (`load` seconds), then to the ledge. */
type Flight = { fromX: number; fromH: number; viaX: number; viaH: number; load: number; to: number; elapsed: number };

const DEPTH = { backdrop: 0, rope: 1, ledge: 2, shadow: 3, prop: 4, mate: 4.5, player: 5, front: 6, puff: 7, snow: 8 } as const;
/** Pivot of the arm above the ground, the arm's length to its bowl and its angles, at the drawn scale. */
const CATAPULT = { scale: 1.3, pivot: 123, arm: 140, loaded: 0.6, fired: 0.95, swing: 0.16 } as const;
const BRIDGE_POST = 98;
/** The ropes hang from "somewhere above": they fade out before their end shows. */
const ROPE_LENGTH = 620;
const SNOWFLAKES = 46;
const BACKDROP_WIDTH = 1400;
/** How much of the world is visible under the ground line. */
const GROUND_MARGIN = 118;
const START_X = 520;
const LAND_POSE_SECONDS = 0.09;
const FLIGHT = { seconds: 1.2, arc: 170 } as const;

type Flake = { image: Phaser.GameObjects.Image; speed: number; drift: number };

export class ClimbScene extends Phaser.Scene {
  /** Written by the on-screen buttons, merged with the keyboard. */
  readonly touch: Record<Action, boolean> = { left: false, right: false, jump: false, pull: false };

  private climber: Climber = createClimber(0);
  private clock = 0;
  private finished = false;
  private lastMeters = -1;
  private landPose = 0;
  private round: RoundKind | null = null;
  private flight: Flight | null = null;
  private hearts: number = ROUND.hearts;
  private shield = false;
  /** Seconds in which nothing hurts. */
  private safe = 0;
  /** The ledge a fall is measured from, and where the catapult shoots back to. */
  private lastLedge = 0;
  /** This fall was already asked about: it goes on until something catches the player. */
  private fallAsked = false;
  /** Cracked ledges: the clock when somebody stepped on them. */
  private readonly stepped = new Map<number, number>();
  private readonly taken = new Set<number>();
  private nextQuickAt = 0;
  private quickIn: number | null = null;
  private viewY = 0;
  private player!: Phaser.GameObjects.Sprite;
  private shadow!: Phaser.GameObjects.Image;
  private backdrop!: Phaser.GameObjects.Image;
  private puffs!: Phaser.GameObjects.Particles.ParticleEmitter;
  private bubble!: Phaser.GameObjects.Image;
  private catapult!: { body: Phaser.GameObjects.Image; arm: Phaser.GameObjects.Image; direction: 1 | -1; firedFor: number };
  private ledgeViews: Phaser.GameObjects.Image[] = [];
  private heartViews: Phaser.GameObjects.Image[] = [];
  /** Moves one obstacle to where the clock says it is. */
  private hazardViews: (() => void)[] = [];
  private movers: { platform: LevelPlatform; parts: { object: { x: number }; offset: number }[] }[] = [];
  private flakes: Flake[] = [];
  private keys: Record<Action, Phaser.Input.Keyboard.Key[]> | null = null;

  /** Roped mode only. */
  private mate: ClimbMate | null = null;
  private hanging = false;
  private carried = false;
  /** Seconds without input on a ledge. */
  private idle = 0;
  /** Right answers of the opening questions, and since when they wait for the mate's. */
  private ready: { correct: number; since: number } | null = null;
  private mateReady: number | null = null;
  private tautFor = 0;
  private sent = { key: "", ago: 0 };
  private notice: RopeNotice | null = null;

  private readonly map: ClimbMap;
  private readonly skin: (typeof SKINS)[ClimbMap["id"]];
  /** Every ledge to stand on: the path first, so path indexes are valid here too. */
  private readonly level: readonly LevelPlatform[];
  private readonly heights: readonly number[];
  private readonly summit: number;
  private readonly renderScale: number;
  private readonly listeners: ClimbEvents;
  private readonly setup: ClimbSetup;
  private readonly startX: number;

  constructor(map: ClimbMap, renderScale: number, listeners: ClimbEvents, setup: ClimbSetup) {
    super("climb");
    this.map = map;
    this.skin = SKINS[map.id];
    this.level = [...map.path, ...map.side];
    this.heights = this.level.map((ledge) => ledge.h);
    this.summit = map.path.length - 1;
    this.renderScale = renderScale;
    this.listeners = listeners;
    this.setup = setup;
    this.startX = setup.player === 2 ? START_X - 130 : START_X;
  }

  preload() {
    const { knight, ...pictures } = this.skin.art;
    const looks = this.setup.player === 2 ? (["knight-2", "knight"] as const) : (["knight", "knight-2"] as const);
    for (const key of ["backdrop", "rope", ...Object.keys(pictures)]) this.load.image(key, artUrl(this.map.id, key));
    const frame = { frameWidth: knight.w, frameHeight: knight.h };
    this.load.spritesheet("knight", artUrl(this.map.id, looks[0]), frame);
    if (this.setup.rope) this.load.spritesheet("mate", artUrl(this.map.id, looks[1]), frame);
  }

  create() {
    this.cameras.main.setZoom(this.renderScale);
    this.backdrop = this.add.image(0, 0, "backdrop").setDepth(DEPTH.backdrop);
    this.backdrop.setScale(BACKDROP_WIDTH / this.backdrop.width);
    this.makeDot();
    this.makeBeam();
    this.level.forEach((platform) => this.addPlatform(platform));
    this.map.hazards.forEach((hazard) => this.addHazard(hazard));
    this.heartViews = this.map.hearts.map(({ x, h }) => this.prop("heart", x, h).setScale(ART_SCALE * 0.8));
    this.catapult = { body: this.prop("catapult", 0, 0).setScale(ART_SCALE * CATAPULT.scale), arm: this.prop("catapult-arm", 0, 0).setScale(ART_SCALE * CATAPULT.scale), direction: 1, firedFor: 0 };

    this.shadow = this.add.image(0, 0, "dot").setTint(this.skin.shadow).setDepth(DEPTH.shadow);
    this.player = addKnight(this, "knight", DEPTH.player);
    if (this.setup.rope) this.mate = new ClimbMate(this, this.skin.art.knight, DEPTH.mate, this.mateAtStart());
    this.bubble = this.add.image(0, 0, "dot").setTint(0x7fd4ff).setScale(2.9 * BODY_SCALE).setAlpha(0.28).setDepth(DEPTH.front);
    this.puffs = this.add
      .particles(0, 0, "dot", { tint: this.skin.dust, speed: { min: 40, max: 150 }, angle: { min: 195, max: 345 }, gravityY: 260, lifespan: { min: 260, max: 520 }, scale: { start: 0.32, end: 0 }, alpha: { start: 0.95, end: 0 }, emitting: false })
      .setDepth(DEPTH.puff);

    for (let i = 0; i < SNOWFLAKES; i += 1) {
      const near = Math.random() ** 2;
      const image = this.add.image(Math.random() * VIEW.width, Math.random() * VIEW.height, "dot").setScale(0.07 + near * 0.16).setAlpha(0.45 + Math.random() * 0.45).setDepth(DEPTH.snow);
      image.setTint(this.skin.dust);
      this.flakes.push({ image, speed: (55 + near * 130) * this.skin.wind.down, drift: (14 + near * 40) * this.skin.wind.side });
    }

    const { keyboard } = this.input;
    const names = KEYS[this.setup.keys ?? "all"];
    const bind = (action: Action) => names[action].map((name) => keyboard!.addKey(name));
    this.keys = keyboard ? { left: bind("left"), right: bind("right"), jump: bind("jump"), pull: bind("pull") } : null;
    this.listeners.onReady();
    this.restart();
  }

  restart() {
    this.climber = createClimber(this.startX);
    this.clock = 0;
    this.finished = false;
    this.lastMeters = -1;
    this.flight = null;
    this.hearts = ROUND.hearts;
    this.shield = false;
    this.safe = 0;
    this.lastLedge = 0;
    this.fallAsked = false;
    this.stepped.clear();
    this.taken.clear();
    this.listeners.onHearts(this.hearts, this.shield);
    this.placeCatapult(this.startX, 0, 1);
    // Roped players would be torn apart by a launch that only one of them gets.
    this.nextQuickAt = this.mate ? Infinity : ROUND.quickEvery;
    Object.assign(this, { hanging: false, carried: false, idle: 0, ready: null, mateReady: null, tautFor: 0 });
    if (this.mate) this.mate.state = this.mateAtStart();
    this.announceQuick(null);
    this.viewY = this.targetViewY();
    this.draw(0);
    this.openRound("START");
  }

  /** Pays for the answers of the open round. Returns the height the player ends up at, in meters, or null while that depends on the mate. */
  finishRound(correct: number): number | null {
    const { climber, round } = this;
    if (!round) return climber.h / PIXELS_PER_METER;
    this.round = null;
    this.safe = ROUND.safeSeconds;
    if (!this.mate) this.nextQuickAt = this.clock + ROUND.quickEvery;
    if (correct === ROUND.questions) this.shield = true;

    let to: number | null = null;
    if (round === "PULL") {
      if (correct > 0) this.setup.rope?.send({ type: "pull", ledge: this.lastLedge });
    } else if (round === "START" && this.setup.rope) {
      this.ready = { correct, since: this.clock };
      this.setup.rope.send({ type: "ready", correct });
      this.listeners.onHearts(this.hearts, this.shield);
      return null;
    } else if (round === "START") {
      to = landingLedge(this.map.path, launchMeters(round, correct, 0) * PIXELS_PER_METER, 1);
      this.shoot(to);
    } else if (round === "QUICK") {
      const target = launchMeters(round, correct, climber.h / PIXELS_PER_METER) * PIXELS_PER_METER;
      const ledge = landingLedge(this.map.path, target, 0);
      if (correct > 0 && this.level[ledge].h > climber.h) this.leap((to = ledge));
    } else if (round === "HEARTS") {
      this.hearts = Math.max(1, correct);
      if (correct === 0) this.leap((to = landingLedge(this.map.path, climber.h - ROUND.heartsDrop * PIXELS_PER_METER, 0)));
    } else if (correct > 0) {
      const { h, cracks } = this.level[this.lastLedge];
      to = cracks ? landingLedge(this.map.path, h, 0) : this.lastLedge;
      this.shoot(to);
    } else {
      this.fallAsked = true;
    }
    this.listeners.onHearts(this.hearts, this.shield);
    return (to === null ? climber.h : this.level[to].h) / PIXELS_PER_METER;
  }

  private leap(to: number) {
    const { x, h } = this.climber;
    this.flight = { fromX: x, fromH: h, viaX: x, viaH: h, load: 0, to, elapsed: 0 };
    this.puffs.explode(26, x, -h);
  }

  /** Drops the player into the catapult on the first ledge below, which then shoots to ledge `to`. */
  private shoot(to: number) {
    const { x, h } = this.climber;
    const floor = this.floorUnder(x, h);
    const viaH = this.placeCatapult(x, floor, this.level[to].x >= x ? 1 : -1);
    this.flight = { fromX: x, fromH: h, viaX: x, viaH, load: Phaser.Math.Clamp((h - floor) / 1100, 0.45, 0.9), to, elapsed: 0 };
  }

  /** Puts the loaded catapult so that its bowl is at `bowlX`; returns the height of the bowl. */
  private placeCatapult(bowlX: number, h: number, direction: 1 | -1): number {
    const { body, arm } = this.catapult;
    const x = bowlX + direction * CATAPULT.arm * Math.cos(CATAPULT.loaded);
    body.setPosition(x, -h).setFlipX(direction < 0);
    const { w, ox } = this.skin.art["catapult-arm"];
    arm.setPosition(x, -h - CATAPULT.pivot).setFlipX(direction < 0).setOrigin(direction < 0 ? 1 - ox / w : ox / w, arm.originY);
    Object.assign(this.catapult, { direction, firedFor: 0 });
    return h + CATAPULT.pivot - CATAPULT.arm * Math.sin(CATAPULT.loaded) + 12;
  }

  private openRound(kind: RoundKind) {
    this.round = kind;
    this.climber.vx = 0;
    this.announceQuick(null);
    this.listeners.onRound(kind);
  }

  private announceQuick(seconds: number | null) {
    if (seconds === this.quickIn) return;
    this.quickIn = seconds;
    this.listeners.onQuickIn(seconds);
  }

  /** One frame of climbing. The clock, and with it everything that moves, stands still during questions and launches. */
  private climb(dt: number) {
    const { climber, level, mate } = this;
    const input = this.readInput();
    const before = climber.h;
    const events = stepClimber(climber, input, level, this.clock, dt, this.solid);
    this.clock += dt;
    this.safe = Math.max(0, this.safe - dt);

    if (mate && climber.vh > 0 && climber.h > ropeCeiling(mate.state, this.heights)) {
      Object.assign(climber, { h: Math.max(before, ropeCeiling(mate.state, this.heights)), vh: 0 });
      this.tautFor = 0.7;
    }
    if (events.jumped) this.puffs.explode(events.doubled ? 16 : 6, climber.x, -climber.h);
    if (events.landed) {
      this.landPose = LAND_POSE_SECONDS;
      this.puffs.explode(10, climber.x, -climber.h);
    }
    if (this.finished) return;

    const ledge = climber.standingOn;
    if (ledge !== null) {
      this.lastLedge = ledge;
      this.fallAsked = false;
      if (level[ledge].cracks && this.crack(ledge) === "whole") this.stepped.set(ledge, this.clock);
    }
    if (this.atTop()) {
      this.finished = true;
      this.announceQuick(null);
      this.listeners.onFinish(this.clock);
      return;
    }

    this.pickHearts();
    if (this.safe === 0) {
      for (const hazard of this.map.hazards) {
        const blow = hazardHit(hazard, climber, this.clock);
        if (!blow) continue;
        this.hurt(blow.x);
        break;
      }
    }
    if (this.round) return;
    if (mate) {
      this.idle = climber.standingOn === null || input.left || input.right || input.jump ? 0 : this.idle + dt;
      if (climber.standingOn === null && ropeCatches(climber, this.lastLedge, mate.state, this.heights)) {
        this.hanging = true;
        return;
      }
      if (this.idle > ROPE.idleAfter && this.lastLedge !== this.summit && mate.state.mode !== "carried" && mate.state.mode !== "hanging") {
        this.carried = true;
        return;
      }
      if (mate.state.mode === "hanging" && climber.standingOn !== null && this.isDown("pull")) {
        this.openRound("PULL");
        return;
      }
    }
    if (climber.standingOn === null && !this.fallAsked && !mate?.state.holds && level[this.lastLedge].h - climber.h > ROUND.deepFall * PIXELS_PER_METER) {
      this.openRound("FALL");
      return;
    }

    const left = Math.ceil(this.nextQuickAt - this.clock);
    // Never interrupt a jump: the round waits for the feet to be on a ledge.
    if (left <= 0 && climber.standingOn !== null) this.openRound("QUICK");
    else this.announceQuick(left <= ROUND.quickWarning ? Math.max(1, left) : null);
  }

  /** Finished: on the summit, and in roped mode with the mate there or on somebody's back. */
  private atTop(): boolean {
    const mate = this.mate?.state;
    const mateUp = mate?.ledge === this.summit && mate.holds;
    if (this.carried) return mateUp;
    return this.climber.standingOn === this.summit && (!mate || mateUp || mate.mode === "carried");
  }

  private readonly solid = (index: number) => this.crack(index) !== "gone";

  private crack(index: number) {
    const since = this.stepped.get(index);
    return crackState(since === undefined ? undefined : this.clock - since);
  }

  private pickHearts() {
    const { climber } = this;
    this.map.hearts.forEach(({ x, h }, index) => {
      if (this.hearts >= ROUND.hearts || this.taken.has(index) || Math.hypot(climber.x - x, climber.h + 60 - h) > 75) return;
      this.taken.add(index);
      this.hearts += 1;
      this.puffs.explode(14, x, -h);
      this.listeners.onHearts(this.hearts, this.shield);
    });
  }

  /** A blow from `fromX`: throws the player back and costs the shield or a heart. */
  private hurt(fromX: number) {
    const { climber } = this;
    this.safe = ROUND.safeSeconds;
    if (this.shield) this.shield = false;
    else this.hearts -= 1;
    Object.assign(climber, { vx: climber.x < fromX ? -340 : 340, vh: 430, standingOn: null, coyote: 0 });
    this.puffs.explode(18, climber.x, -climber.h - 60);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) this.cameras.main.shake(140, 0.007);
    this.listeners.onHearts(this.hearts, this.shield);
    if (this.hearts === 0) this.openRound("HEARTS");
  }

  private mateAtStart(): MateState {
    return { x: this.setup.player === 2 ? START_X : START_X - 130, h: 0, facing: 1, mode: "asked", ledge: 0, holds: true };
  }

  /** What the mate's screen has to say. */
  receive(message: RopeMessage) {
    if (!this.mate) return;
    if (message.type === "ready") this.mateReady = message.correct;
    else if (message.type === "pull") {
      if (!this.hanging) return;
      this.hanging = false;
      this.leap(message.ledge);
    } else {
      this.mate.state = message.state;
      // Both stood still: somebody has to do the carrying.
      if (this.carried && message.state.mode === "carried") this.stand(this.lastLedge);
    }
  }

  /** Off the rope or off the mate's back, onto a ledge. */
  private stand(ledge: number) {
    const { climber } = this;
    const platform = this.level[ledge];
    const x = platformX(platform, this.clock);
    const reach = platform.half * 0.7;
    Object.assign(climber, { x: Phaser.Math.Clamp(climber.x, x - reach, x + reach), h: platform.h, vx: 0, vh: 0, standingOn: ledge, buffered: 0, jumpHeld: true });
    Object.assign(this, { hanging: false, carried: false, idle: 0, lastLedge: ledge, safe: ROUND.safeSeconds, landPose: LAND_POSE_SECONDS });
    this.stepped.delete(ledge);
  }

  /** At the end of the rope: holding jump climbs up to the mate's ledge. */
  private hang(dt: number) {
    const { climber } = this;
    const { state } = this.mate!;
    climber.vx = 0;
    if (!state.holds) {
      this.hanging = false;
      return;
    }
    climber.vh = this.readInput().jump ? ROPE.climbSpeed : 0;
    const ledge = this.level[state.ledge];
    const left = ledge.h - climber.h;
    const step = climber.vh * dt;
    if (step >= left) {
      this.stand(state.ledge);
      return;
    }
    climber.x += (platformX(ledge, this.clock) - climber.x) * (step / left);
    climber.h += step;
  }

  private ride() {
    const { climber } = this;
    const mate = this.mate!;
    Object.assign(climber, { x: mate.x - 18, h: mate.h + 30, vx: 0, vh: 0, facing: mate.state.facing, standingOn: null });
    const input = this.readInput();
    if (this.atTop()) {
      this.finished = true;
      this.listeners.onFinish(this.clock);
    } else if (mate.state.holds && (input.left || input.right || input.jump)) this.stand(mate.state.ledge);
  }

  /** The clock of a roped pair never stops, so a moving ledge keeps carrying a player who is answering. */
  private waitOnLedge(dt: number) {
    if (this.climber.standingOn !== null) stepClimber(this.climber, { left: false, right: false, jump: false }, this.level, this.clock, dt, this.solid);
  }

  private followRope(rope: RopeLink, mate: ClimbMate, dt: number) {
    const { climber, ready } = this;
    this.clock = rope.clock();
    this.tautFor = Math.max(0, this.tautFor - dt);
    if (ready && (this.mateReady !== null || this.clock - ready.since > ROPE.waitForMate)) {
      const average = Math.round((ready.correct + (this.mateReady ?? ready.correct)) / 2);
      this.ready = null;
      this.mateReady = null;
      this.shoot(landingLedge(this.map.path, launchMeters("START", average, 0) * PIXELS_PER_METER, 1));
    }

    const mode = this.carried ? "carried" : this.hanging ? "hanging" : this.round || this.ready ? "asked" : "free";
    const holds = (mode === "free" || mode === "asked") && climber.h > this.heights[this.lastLedge] - 20;
    const key = `${mode} ${this.lastLedge} ${holds}`;
    this.sent.ago += dt;
    if (key !== this.sent.key || this.sent.ago >= ROPE.sendEvery) {
      this.sent = { key, ago: 0 };
      rope.send({ type: "state", state: { x: climber.x, h: climber.h, facing: climber.facing, mode, ledge: this.lastLedge, holds } });
    }

    const notice = this.ropeNotice(mate.state);
    if (notice !== this.notice) {
      this.notice = notice;
      this.listeners.onRope?.(notice);
    }
  }

  private ropeNotice(mate: MateState): RopeNotice | null {
    if (this.finished || this.round || this.flight) return null;
    if (this.ready) return "waitStart";
    if (this.carried) return "carried";
    if (this.hanging) return "hanging";
    if (mate.mode === "hanging") return "pull";
    if (this.climber.standingOn === this.summit) return "waitTop";
    if (this.tautFor > 0) return "taut";
    return mate.mode === "carried" ? "carrying" : null;
  }

  private fly(flight: Flight, dt: number) {
    const { climber } = this;
    const target = this.level[flight.to];
    const targetX = platformX(target, this.clock);
    const before = climber.h;
    const wasLoading = flight.elapsed < flight.load;
    flight.elapsed += dt;
    climber.standingOn = null;
    if (flight.elapsed < flight.load) {
      const t = flight.elapsed / flight.load;
      climber.x = flight.fromX;
      climber.h = Phaser.Math.Linear(flight.fromH, flight.viaH, t * t);
      climber.vh = dt > 0 ? (climber.h - before) / dt : 0;
      return;
    }
    if (wasLoading) this.puffs.explode(30, flight.viaX, -flight.viaH);
    if (flight.load > 0) this.catapult.firedFor += dt;
    const t = Math.min(1, (flight.elapsed - flight.load) / FLIGHT.seconds);
    climber.x = Phaser.Math.Linear(flight.viaX, targetX, t);
    climber.h = Phaser.Math.Linear(flight.viaH, target.h, t) + 4 * FLIGHT.arc * t * (1 - t);
    climber.vh = dt > 0 ? (climber.h - before) / dt : 0;
    climber.facing = targetX >= flight.viaX ? 1 : -1;
    if (t < 1) return;
    // jumpHeld: a jump key still down from before the questions must not fire on touchdown.
    Object.assign(climber, { x: targetX, h: target.h, vx: 0, vh: 0, standingOn: flight.to, coyote: 0, buffered: 0, jumpHeld: true });
    this.flight = null;
    this.lastLedge = flight.to;
    this.stepped.delete(flight.to);
    this.landPose = LAND_POSE_SECONDS;
    this.puffs.explode(16, climber.x, -climber.h);
  }

  update(_time: number, deltaMs: number) {
    // A long stall (tab hidden, slow phone) must not become one giant step through a ledge.
    const dt = Math.min(deltaMs / 1000, 1 / 20);
    if (this.flight) this.fly(this.flight, dt);
    else if (this.hanging) this.hang(dt);
    else if (this.carried) this.ride();
    else if (!this.round && !this.ready) this.climb(dt);
    else if (this.mate) this.waitOnLedge(dt);
    if (this.mate && this.setup.rope) this.followRope(this.setup.rope, this.mate, dt);

    const meters = Math.floor(Math.min(this.climber.h, this.level[this.summit].h) / PIXELS_PER_METER);
    if (meters !== this.lastMeters) {
      this.lastMeters = meters;
      this.listeners.onHeight(meters);
    }
    this.draw(dt);
  }

  private readInput(): ClimbInput {
    if (this.finished) return { left: false, right: false, jump: false };
    return { left: this.isDown("left"), right: this.isDown("right"), jump: this.isDown("jump") };
  }

  private isDown(action: Action): boolean {
    return this.touch[action] || Boolean(this.keys?.[action].some((key) => key.isDown));
  }

  private targetViewY() {
    return Math.min(GROUND_MARGIN - VIEW.height / 2, -this.climber.h - 70);
  }

  private draw(dt: number) {
    const { climber } = this;
    this.viewY += (this.targetViewY() - this.viewY) * (1 - Math.exp(-dt * 7));
    this.cameras.main.centerOn(VIEW.width / 2, this.viewY);

    const progress = Math.min(1, climber.h / this.level[this.summit].h);
    const slack = (this.backdrop.displayHeight - VIEW.height) / 2;
    const backdropTarget = slack * (2 * progress - 1);
    const backdropOffset = dt === 0 ? backdropTarget : Phaser.Math.Linear(this.backdrop.getData("offset") as number, backdropTarget, 1 - Math.exp(-dt * 3));
    this.backdrop.setData("offset", backdropOffset).setPosition(VIEW.width / 2 - (climber.x - VIEW.width / 2) * 0.04, this.viewY + backdropOffset);

    for (const { platform, parts } of this.movers) {
      const x = platformX(platform, this.clock);
      for (const part of parts) part.object.x = x + part.offset;
    }

    this.landPose = Math.max(0, this.landPose - dt);
    const { x, h, vx, vh, facing } = climber;
    poseKnight(this.player, this.skin.art.knight, this.clock, { x, h, vx, vh, facing, standing: climber.standingOn !== null, landing: this.landPose > 0 });
    this.player.setRotation(this.hanging ? Math.sin(this.clock * 2.4) * 0.09 : 0);
    this.mate?.draw(dt, this.clock, climber, this.hanging || this.tautFor > 0);

    this.drawProps();

    const floor = this.floorUnder(climber.x, climber.h);
    const gap = Math.min(1, (climber.h - floor) / 320);
    this.shadow.setPosition(climber.x, -floor + 5).setScale((1.5 - gap * 0.7) * BODY_SCALE, (0.32 - gap * 0.14) * BODY_SCALE).setAlpha(0.5 - gap * 0.38);

    const top = this.viewY - VIEW.height / 2;
    for (const { image, speed, drift } of this.flakes) {
      image.x = Phaser.Math.Wrap(image.x + drift * dt, -20, VIEW.width + 20);
      image.y = Phaser.Math.Wrap(image.y + speed * dt, top - 20, top + VIEW.height + 20);
    }
  }

  /** Height of the highest whole ledge under the point. */
  private floorUnder(x: number, h: number): number {
    return this.level.reduce((best, p, index) => (p.h <= h + 1 && p.h > best && Math.abs(x - platformX(p, this.clock)) <= p.half && this.crack(index) !== "gone" ? p.h : best), 0);
  }

  private drawProps() {
    const { climber, catapult } = this;
    this.hazardViews.forEach((place) => place());
    this.heartViews.forEach((view, index) => view.setVisible(!this.taken.has(index)).setY(-this.map.hearts[index].h + Math.sin(this.clock * 3 + index) * 6));
    this.level.forEach((ledge, index) => {
      if (!ledge.cracks) return;
      const state = this.crack(index);
      const view = this.ledgeViews[index];
      if (state === "gone" && view.visible) this.puffs.explode(22, ledge.x, -ledge.h);
      view.setVisible(state !== "gone").setX(ledge.x + (state === "shaking" ? Math.sin(this.clock * 70) * 3 : 0));
    });
    const swing = Math.min(1, catapult.firedFor / CATAPULT.swing);
    catapult.arm.setRotation(catapult.direction * Phaser.Math.Linear(-CATAPULT.loaded, CATAPULT.fired, swing));
    this.bubble.setVisible(this.shield).setPosition(climber.x, -climber.h - 62 * BODY_SCALE);
    this.player.setAlpha(this.safe > 0 && !this.flight && Math.floor(this.clock * 14) % 2 ? 0.45 : 1);
  }

  private prop(key: string, x: number, h: number) {
    const { w, h: height, ox, oy } = this.skin.art[key];
    return this.add.image(x, -h, key).setOrigin(ox / w, oy / height).setScale(ART_SCALE).setDepth(DEPTH.prop);
  }

  private addHazard(hazard: Hazard) {
    const { x, h } = hazard;
    if (hazard.kind === "log") {
      const rope = this.add.tileSprite(x, -h, this.textures.get("rope").getSourceImage().width, hazard.length / ART_SCALE, "rope").setOrigin(0.5, 0).setScale(ART_SCALE).setDepth(DEPTH.rope);
      const wood = this.prop("log", x, h);
      this.hazardViews.push(() => {
        const spot = logAt(hazard, this.clock);
        rope.setRotation(-spot.angle);
        wood.setPosition(spot.x, -spot.h).setRotation(-spot.angle);
      });
      return;
    }
    if (hazard.kind === "boulder") {
      const rock = this.prop("boulder", x, h);
      this.hazardViews.push(() => {
        const spot = sawAt(hazard, this.clock);
        rock.setPosition(spot.x, -spot.h).setRotation((spot.x - x) / 38);
      });
      return;
    }
    if (hazard.kind === "saw") {
      this.add.line(0, 0, x, -h, hazard.to.x, -hazard.to.h, 0x2b3350).setOrigin(0).setLineWidth(3).setDepth(DEPTH.rope);
      const blade = this.prop("saw", x, h);
      this.hazardViews.push(() => {
        const spot = sawAt(hazard, this.clock);
        blade.setPosition(spot.x, -spot.h).setRotation(this.clock * 11);
      });
      return;
    }
    if (hazard.kind === "beam") {
      this.prop("beam", x, h);
      const beam = this.add.image(x, -h - BEAM.foot, "ray").setOrigin(0.5, 1).setDepth(DEPTH.front);
      const { spray } = this.skin.beam;
      const drops = spray
        ? this.add
            .particles(x, -h - BEAM.foot, "dot", { tint: spray, blendMode: "ADD", x: { min: -10, max: 10 }, speedY: { min: -560, max: -380 }, speedX: { min: -26, max: 26 }, lifespan: { min: 300, max: 520 }, scale: { start: 0.75, end: 0.1 }, alpha: { start: 0.85, end: 0 }, frequency: 12, emitting: false })
            .setDepth(DEPTH.front)
        : null;
      this.hazardViews.push(() => {
        const state = beamState(hazard, this.clock);
        const pulse = 0.85 + 0.15 * Math.sin(this.clock * 40);
        if (drops) drops.emitting = state === "on";
        beam.setVisible(state !== "off").setAlpha(state === "on" ? 1 : 0.5 * pulse).setDisplaySize(state === "on" ? 46 * pulse : 10, BEAM.length - BEAM.foot);
      });
      return;
    }
    if (hazard.kind === "thrower") {
      const { w, ox } = this.skin.art.thrower;
      const { w: throwW, ox: throwOx } = this.skin.art["thrower-armed"];
      const left = hazard.facing < 0;
      const calm = this.prop("thrower", x, h).setFlipX(left);
      const armed = this.prop("thrower-armed", x, h).setFlipX(left);
      if (left) {
        calm.setOrigin(1 - ox / w, calm.originY);
        armed.setOrigin(1 - throwOx / throwW, armed.originY);
      }
      const ball = this.prop("ball", x, h).setDepth(DEPTH.front);
      this.hazardViews.push(() => {
        const now = throwerAt(hazard, this.clock);
        armed.setVisible(now.armed);
        calm.setVisible(!now.armed);
        ball.setVisible(now.ball !== null);
        if (now.ball) ball.setPosition(now.ball.x, -now.ball.h).setRotation(this.clock * 6);
      });
      return;
    }
    this.prop("fence", x, h);
  }

  private addPlatform(platform: LevelPlatform) {
    const { w, h, ox, oy } = this.skin.art[platform.art];
    const body = this.add.image(platform.x, -platform.h, platform.art).setOrigin(ox / w, oy / h).setScale(ART_SCALE).setDepth(DEPTH.ledge);
    const parts: { object: { x: number }; offset: number }[] = [{ object: body, offset: 0 }];
    if (platform.art === "bridge") {
      const ropeWidth = this.textures.get("rope").getSourceImage().width;
      for (const offset of [-BRIDGE_POST, BRIDGE_POST]) {
        const rope = this.add.tileSprite(platform.x + offset, -platform.h - 30, ropeWidth, ROPE_LENGTH / ART_SCALE, "rope").setOrigin(0.5, 1).setScale(ART_SCALE).setDepth(DEPTH.rope).setAlpha(0, 0, 1, 1);
        parts.push({ object: rope, offset });
      }
    }
    this.ledgeViews.push(body);
    if (platform.move) this.movers.push({ platform, parts });
  }

  /** Hot core, coloured glow, fading out at the top. */
  private makeBeam() {
    const texture = this.textures.createCanvas("ray", 64, 256);
    if (!texture) return;
    const { context } = texture;
    const glow = context.createLinearGradient(0, 0, 64, 0);
    const { edge, core } = this.skin.beam;
    for (const [stop, color] of [[0, `rgba(${edge},0)`], [0.3, `rgba(${edge},.75)`], [0.5, `rgba(${core},1)`], [0.7, `rgba(${edge},.75)`], [1, `rgba(${edge},0)`]] as const) glow.addColorStop(stop, color);
    context.fillStyle = glow;
    context.fillRect(0, 0, 64, 256);
    const fade = context.createLinearGradient(0, 0, 0, 90);
    fade.addColorStop(0, "rgba(0,0,0,1)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    context.globalCompositeOperation = "destination-out";
    context.fillStyle = fade;
    context.fillRect(0, 0, 64, 90);
    texture.refresh();
  }

  /** Soft white dot shared by snow, puffs and the shadow. */
  private makeDot() {
    const size = 64;
    const texture = this.textures.createCanvas("dot", size, size);
    if (!texture) return;
    const gradient = texture.context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.45, "rgba(255,255,255,0.85)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    texture.context.fillStyle = gradient;
    texture.context.fillRect(0, 0, size, size);
    texture.refresh();
  }
}
