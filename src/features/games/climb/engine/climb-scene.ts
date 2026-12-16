// Draws the climb with Phaser. Knows nothing about React or the LMS: data in through the config, events out through callbacks.
import * as Phaser from "phaser";

import art from "@/features/games/climb/assets/art.json";
import backdropUrl from "@/features/games/climb/assets/backdrop.webp";
import bridgeUrl from "@/features/games/climb/assets/bridge.webp";
import catapultArmUrl from "@/features/games/climb/assets/catapult-arm.webp";
import catapultUrl from "@/features/games/climb/assets/catapult.webp";
import fenceUrl from "@/features/games/climb/assets/fence.webp";
import groundUrl from "@/features/games/climb/assets/ground.webp";
import heartUrl from "@/features/games/climb/assets/heart.webp";
import knightUrl from "@/features/games/climb/assets/knight.webp";
import laserUrl from "@/features/games/climb/assets/laser.webp";
import ledgeIceUrl from "@/features/games/climb/assets/ledge-ice.webp";
import ledgeLampUrl from "@/features/games/climb/assets/ledge-lamp.webp";
import ledgeMidUrl from "@/features/games/climb/assets/ledge-mid.webp";
import ledgeSmallUrl from "@/features/games/climb/assets/ledge-small.webp";
import ledgeWideUrl from "@/features/games/climb/assets/ledge-wide.webp";
import ropeUrl from "@/features/games/climb/assets/rope.webp";
import sawUrl from "@/features/games/climb/assets/saw.webp";
import snowballUrl from "@/features/games/climb/assets/snowball.webp";
import snowmanThrowUrl from "@/features/games/climb/assets/snowman-throw.webp";
import snowmanUrl from "@/features/games/climb/assets/snowman.webp";
import summitUrl from "@/features/games/climb/assets/summit.webp";
import { crackState, hazardHit, LASER, laserState, sawAt, snowmanAt, type Hazard } from "@/features/games/climb/engine/climb-hazards";
import { PIXELS_PER_METER, type ClimbMap, type LevelPlatform, type PlatformArt } from "@/features/games/climb/engine/climb-level";
import { createClimber, platformX, stepClimber, type ClimbInput, type Climber } from "@/features/games/climb/engine/climb-physics";
import { landingLedge, launchMeters, ROUND, type RoundKind } from "@/features/games/climb/engine/climb-rounds";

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
};

/** The player is carried by a launch instead of by the movement rules: first into the catapult (`load` seconds), then to the ledge. */
type Flight = { fromX: number; fromH: number; viaX: number; viaH: number; load: number; to: number; elapsed: number };

/** The art is exported at 1.5 px per game pixel. */
const ART_SCALE = 1 / 1.5;
const PLATFORM_URLS: Record<PlatformArt, string> = { ground: groundUrl, "ledge-wide": ledgeWideUrl, "ledge-lamp": ledgeLampUrl, "ledge-mid": ledgeMidUrl, "ledge-small": ledgeSmallUrl, "ledge-ice": ledgeIceUrl, bridge: bridgeUrl, summit: summitUrl };
const PROP_URLS = { fence: fenceUrl, saw: sawUrl, laser: laserUrl, snowman: snowmanUrl, "snowman-throw": snowmanThrowUrl, snowball: snowballUrl, catapult: catapultUrl, "catapult-arm": catapultArmUrl, heart: heartUrl };
const DEPTH = { backdrop: 0, rope: 1, ledge: 2, shadow: 3, prop: 4, player: 5, front: 6, puff: 7, snow: 8 } as const;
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
const FRAME = { rise: 20, apex: 22, fall: 23, land: 25 } as const;
const LAND_POSE_SECONDS = 0.09;
const FLIGHT = { seconds: 1.2, arc: 170 } as const;

type Flake = { image: Phaser.GameObjects.Image; speed: number; drift: number };

export class ClimbScene extends Phaser.Scene {
  /** Written by the on-screen buttons, merged with the keyboard. */
  readonly touch: ClimbInput = { left: false, right: false, jump: false };

  private climber: Climber = createClimber(START_X);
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
  private keys: Record<"left" | "right" | "a" | "d" | "jump" | "up" | "w", Phaser.Input.Keyboard.Key> | null = null;

  private readonly map: ClimbMap;
  /** Every ledge to stand on: the path first, so path indexes are valid here too. */
  private readonly level: readonly LevelPlatform[];
  private readonly pathHeights: readonly number[];
  private readonly summit: number;
  private readonly renderScale: number;
  private readonly listeners: ClimbEvents;

  constructor(map: ClimbMap, renderScale: number, listeners: ClimbEvents) {
    super("climb");
    this.map = map;
    this.level = [...map.path, ...map.side];
    this.pathHeights = map.path.map((ledge) => ledge.h);
    this.summit = map.path.length - 1;
    this.renderScale = renderScale;
    this.listeners = listeners;
  }

  preload() {
    this.load.image("backdrop", backdropUrl);
    this.load.image("rope", ropeUrl);
    this.load.spritesheet("knight", knightUrl, { frameWidth: art.knight.w, frameHeight: art.knight.h });
    for (const [key, url] of Object.entries({ ...PLATFORM_URLS, ...PROP_URLS })) this.load.image(key, url);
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

    this.anims.create({ key: "run", frames: this.anims.generateFrameNumbers("knight", { start: 0, end: 11 }), frameRate: 22, repeat: -1 });
    this.anims.create({ key: "idle", frames: this.anims.generateFrameNumbers("knight", { start: 12, end: 19 }), frameRate: 8, repeat: -1 });
    this.shadow = this.add.image(0, 0, "dot").setTint(0x2a3766).setDepth(DEPTH.shadow);
    this.player = this.add.sprite(0, 0, "knight", 12).setScale(ART_SCALE).setDepth(DEPTH.player);
    this.bubble = this.add.image(0, 0, "dot").setTint(0x7fd4ff).setScale(2.9).setAlpha(0.28).setDepth(DEPTH.front);
    this.puffs = this.add
      .particles(0, 0, "dot", { speed: { min: 40, max: 150 }, angle: { min: 195, max: 345 }, gravityY: 260, lifespan: { min: 260, max: 520 }, scale: { start: 0.32, end: 0 }, alpha: { start: 0.95, end: 0 }, emitting: false })
      .setDepth(DEPTH.puff);

    for (let i = 0; i < SNOWFLAKES; i += 1) {
      const near = Math.random() ** 2;
      const image = this.add.image(Math.random() * VIEW.width, Math.random() * VIEW.height, "dot").setScale(0.07 + near * 0.16).setAlpha(0.45 + Math.random() * 0.45).setDepth(DEPTH.snow);
      this.flakes.push({ image, speed: 55 + near * 130, drift: -14 - near * 40 });
    }

    this.keys = (this.input.keyboard?.addKeys({ left: "LEFT", right: "RIGHT", a: "A", d: "D", jump: "SPACE", up: "UP", w: "W" }) ?? null) as typeof this.keys;
    this.listeners.onReady();
    this.restart();
  }

  restart() {
    this.climber = createClimber(START_X);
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
    this.placeCatapult(START_X, 0, 1);
    this.nextQuickAt = ROUND.quickEvery;
    this.announceQuick(null);
    this.viewY = this.targetViewY();
    this.draw(0);
    this.openRound("START");
  }

  /** Pays for the answers of the open round. Returns the height the player ends up at, in meters. */
  finishRound(correct: number): number {
    const { climber, round } = this;
    if (!round) return climber.h / PIXELS_PER_METER;
    this.round = null;
    this.safe = ROUND.safeSeconds;
    this.nextQuickAt = this.clock + ROUND.quickEvery;
    if (correct === ROUND.questions) this.shield = true;

    let to: number | null = null;
    if (round === "START") {
      to = landingLedge(this.pathHeights, launchMeters(round, correct, 0) * PIXELS_PER_METER, 1);
      this.shoot(to);
    } else if (round === "QUICK") {
      const target = launchMeters(round, correct, climber.h / PIXELS_PER_METER) * PIXELS_PER_METER;
      const ledge = landingLedge(this.pathHeights, target, 0);
      if (correct > 0 && this.pathHeights[ledge] > climber.h) this.leap((to = ledge));
    } else if (round === "HEARTS") {
      this.hearts = Math.max(1, correct);
      if (correct === 0) this.leap((to = landingLedge(this.pathHeights, climber.h - ROUND.heartsDrop * PIXELS_PER_METER, 0)));
    } else if (correct > 0) {
      to = this.lastLedge;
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
    const { w, ox } = art["catapult-arm"];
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
    const { climber, level } = this;
    const events = stepClimber(climber, this.readInput(), level, this.clock, dt, (index) => this.crack(index) !== "gone");
    this.clock += dt;
    this.safe = Math.max(0, this.safe - dt);

    if (events.jumped) this.puffs.explode(6, climber.x, -climber.h);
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
    if (ledge === this.summit) {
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
    if (climber.standingOn === null && !this.fallAsked && level[this.lastLedge].h - climber.h > ROUND.deepFall * PIXELS_PER_METER) {
      this.openRound("FALL");
      return;
    }

    const left = Math.ceil(this.nextQuickAt - this.clock);
    // Never interrupt a jump: the round waits for the feet to be on a ledge.
    if (left <= 0 && climber.standingOn !== null) this.openRound("QUICK");
    else this.announceQuick(left <= ROUND.quickWarning ? Math.max(1, left) : null);
  }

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
    this.stepped.delete(flight.to);
    this.landPose = LAND_POSE_SECONDS;
    this.puffs.explode(16, climber.x, -climber.h);
  }

  update(_time: number, deltaMs: number) {
    // A long stall (tab hidden, slow phone) must not become one giant step through a ledge.
    const dt = Math.min(deltaMs / 1000, 1 / 20);
    if (this.flight) this.fly(this.flight, dt);
    else if (!this.round) this.climb(dt);

    const meters = Math.floor(Math.min(this.climber.h, this.level[this.summit].h) / PIXELS_PER_METER);
    if (meters !== this.lastMeters) {
      this.lastMeters = meters;
      this.listeners.onHeight(meters);
    }
    this.draw(dt);
  }

  private readInput(): ClimbInput {
    if (this.finished) return { left: false, right: false, jump: false };
    const k = this.keys;
    return {
      left: this.touch.left || Boolean(k?.left.isDown || k?.a.isDown),
      right: this.touch.right || Boolean(k?.right.isDown || k?.d.isDown),
      jump: this.touch.jump || Boolean(k?.jump.isDown || k?.up.isDown || k?.w.isDown),
    };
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
    const originX = art.knight.ox / art.knight.w;
    this.player
      .setPosition(climber.x, -climber.h)
      .setFlipX(climber.facing < 0)
      .setOrigin(climber.facing < 0 ? 1 - originX : originX, art.knight.oy / art.knight.h);
    this.pose();

    this.drawProps();

    const floor = this.floorUnder(climber.x, climber.h);
    const gap = Math.min(1, (climber.h - floor) / 320);
    this.shadow.setPosition(climber.x, -floor + 5).setScale(1.5 - gap * 0.7, 0.32 - gap * 0.14).setAlpha(0.5 - gap * 0.38);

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
    this.bubble.setVisible(this.shield).setPosition(climber.x, -climber.h - 62);
    this.player.setAlpha(this.safe > 0 && !this.flight && Math.floor(this.clock * 14) % 2 ? 0.45 : 1);
  }

  private pose() {
    const { climber, player } = this;
    if (climber.standingOn === null) {
      player.anims.stop();
      const flutter = Math.floor(this.clock * 12) % 2;
      if (Math.abs(climber.vh) < 170) player.setFrame(FRAME.apex);
      else player.setFrame((climber.vh > 0 ? FRAME.rise : FRAME.fall) + flutter);
    } else if (Math.abs(climber.vx) > 40) {
      player.anims.play("run", true);
    } else if (this.landPose > 0) {
      player.anims.stop();
      player.setFrame(FRAME.land);
    } else {
      player.anims.play("idle", true);
    }
  }

  private prop(key: keyof typeof PROP_URLS, x: number, h: number) {
    const { w, h: height, ox, oy } = art[key];
    return this.add.image(x, -h, key).setOrigin(ox / w, oy / height).setScale(ART_SCALE).setDepth(DEPTH.prop);
  }

  private addHazard(hazard: Hazard) {
    const { x, h } = hazard;
    if (hazard.kind === "saw") {
      this.add.line(0, 0, x, -h, hazard.to.x, -hazard.to.h, 0x2b3350).setOrigin(0).setLineWidth(3).setDepth(DEPTH.rope);
      const blade = this.prop("saw", x, h);
      this.hazardViews.push(() => {
        const spot = sawAt(hazard, this.clock);
        blade.setPosition(spot.x, -spot.h).setRotation(this.clock * 11);
      });
      return;
    }
    if (hazard.kind === "laser") {
      this.prop("laser", x, h);
      const beam = this.add.image(x, -h - LASER.foot, "beam").setOrigin(0.5, 1).setDepth(DEPTH.front);
      this.hazardViews.push(() => {
        const state = laserState(hazard, this.clock);
        const pulse = 0.85 + 0.15 * Math.sin(this.clock * 40);
        beam.setVisible(state !== "off").setAlpha(state === "on" ? 1 : 0.5 * pulse).setDisplaySize(state === "on" ? 46 * pulse : 10, LASER.length - LASER.foot);
      });
      return;
    }
    if (hazard.kind === "snowman") {
      const { w, ox } = art.snowman;
      const { w: throwW, ox: throwOx } = art["snowman-throw"];
      const left = hazard.facing < 0;
      const calm = this.prop("snowman", x, h).setFlipX(left);
      const armed = this.prop("snowman-throw", x, h).setFlipX(left);
      if (left) {
        calm.setOrigin(1 - ox / w, calm.originY);
        armed.setOrigin(1 - throwOx / throwW, armed.originY);
      }
      const ball = this.prop("snowball", x, h).setDepth(DEPTH.front);
      this.hazardViews.push(() => {
        const now = snowmanAt(hazard, this.clock);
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
    const { w, h, ox, oy } = art[platform.art];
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

  /** White-hot core, red glow, fading out at the top. */
  private makeBeam() {
    const texture = this.textures.createCanvas("beam", 64, 256);
    if (!texture) return;
    const { context } = texture;
    const glow = context.createLinearGradient(0, 0, 64, 0);
    for (const [stop, color] of [[0, "rgba(255,30,60,0)"], [0.3, "rgba(255,30,60,.75)"], [0.5, "rgba(255,240,240,1)"], [0.7, "rgba(255,30,60,.75)"], [1, "rgba(255,30,60,0)"]] as const) glow.addColorStop(stop, color);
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
