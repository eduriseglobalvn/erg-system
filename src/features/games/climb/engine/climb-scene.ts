// Draws the climb with Phaser. Knows nothing about React or the LMS: data in through the config, events out through callbacks.
import * as Phaser from "phaser";

import art from "@/features/games/climb/assets/art.json";
import backdropUrl from "@/features/games/climb/assets/backdrop.webp";
import bridgeUrl from "@/features/games/climb/assets/bridge.webp";
import groundUrl from "@/features/games/climb/assets/ground.webp";
import knightUrl from "@/features/games/climb/assets/knight.webp";
import ledgeLampUrl from "@/features/games/climb/assets/ledge-lamp.webp";
import ledgeMidUrl from "@/features/games/climb/assets/ledge-mid.webp";
import ledgeSmallUrl from "@/features/games/climb/assets/ledge-small.webp";
import ledgeWideUrl from "@/features/games/climb/assets/ledge-wide.webp";
import ropeUrl from "@/features/games/climb/assets/rope.webp";
import summitUrl from "@/features/games/climb/assets/summit.webp";
import { PIXELS_PER_METER, type LevelPlatform, type PlatformArt } from "@/features/games/climb/engine/climb-level";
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
};

/** The player is carried by a launch instead of by the movement rules. */
type Flight = { fromX: number; fromH: number; to: number; elapsed: number };

/** The art is exported at 1.5 px per game pixel. */
const ART_SCALE = 1 / 1.5;
const PLATFORM_URLS: Record<PlatformArt, string> = { ground: groundUrl, "ledge-wide": ledgeWideUrl, "ledge-lamp": ledgeLampUrl, "ledge-mid": ledgeMidUrl, "ledge-small": ledgeSmallUrl, bridge: bridgeUrl, summit: summitUrl };
const DEPTH = { backdrop: 0, rope: 1, ledge: 2, shadow: 3, player: 4, puff: 5, snow: 6 } as const;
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
  /** Best height in game pixels since the last launch: the mark a RETURN round pays against. */
  private peak = 0;
  private nextQuickAt = 0;
  private quickIn: number | null = null;
  private viewY = 0;
  private player!: Phaser.GameObjects.Sprite;
  private shadow!: Phaser.GameObjects.Image;
  private backdrop!: Phaser.GameObjects.Image;
  private puffs!: Phaser.GameObjects.Particles.ParticleEmitter;
  private movers: { platform: LevelPlatform; parts: { object: { x: number }; offset: number }[] }[] = [];
  private flakes: Flake[] = [];
  private keys: Record<"left" | "right" | "a" | "d" | "jump" | "up" | "w", Phaser.Input.Keyboard.Key> | null = null;

  private readonly level: readonly LevelPlatform[];
  private readonly renderScale: number;
  private readonly listeners: ClimbEvents;

  constructor(level: readonly LevelPlatform[], renderScale: number, listeners: ClimbEvents) {
    super("climb");
    this.level = level;
    this.renderScale = renderScale;
    this.listeners = listeners;
  }

  preload() {
    this.load.image("backdrop", backdropUrl);
    this.load.image("rope", ropeUrl);
    this.load.spritesheet("knight", knightUrl, { frameWidth: art.knight.w, frameHeight: art.knight.h });
    for (const [key, url] of Object.entries(PLATFORM_URLS)) this.load.image(key, url);
  }

  create() {
    this.cameras.main.setZoom(this.renderScale);
    this.backdrop = this.add.image(0, 0, "backdrop").setDepth(DEPTH.backdrop);
    this.backdrop.setScale(BACKDROP_WIDTH / this.backdrop.width);
    this.makeDot();
    this.level.forEach((platform) => this.addPlatform(platform));

    this.anims.create({ key: "run", frames: this.anims.generateFrameNumbers("knight", { start: 0, end: 11 }), frameRate: 22, repeat: -1 });
    this.anims.create({ key: "idle", frames: this.anims.generateFrameNumbers("knight", { start: 12, end: 19 }), frameRate: 8, repeat: -1 });
    this.shadow = this.add.image(0, 0, "dot").setTint(0x2a3766).setDepth(DEPTH.shadow);
    this.player = this.add.sprite(0, 0, "knight", 12).setScale(ART_SCALE).setDepth(DEPTH.player);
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
    this.peak = 0;
    this.nextQuickAt = ROUND.quickEvery;
    this.announceQuick(null);
    this.viewY = this.targetViewY();
    this.draw(0);
    this.openRound("START");
  }

  /** Pays for the answers of the open round and launches the player. Returns the height landed on, in meters. */
  finishRound(correct: number): number {
    const { climber, level } = this;
    const here = climber.standingOn ?? 0;
    if (!this.round) return climber.h / PIXELS_PER_METER;
    const meters = launchMeters(this.round, correct, { peak: this.peak / PIXELS_PER_METER, current: climber.h / PIXELS_PER_METER });
    const to = landingLedge(level.map((platform) => platform.h), meters * PIXELS_PER_METER, this.round === "QUICK" ? here : 1);
    this.round = null;
    this.nextQuickAt = this.clock + ROUND.quickEvery;
    if (to !== here) {
      this.flight = { fromX: climber.x, fromH: climber.h, to, elapsed: 0 };
      this.puffs.explode(26, climber.x, -climber.h);
    }
    return level[to].h / PIXELS_PER_METER;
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

  /** One frame of climbing. The clock, and with it the moving bridges, stands still during questions and launches. */
  private climb(dt: number) {
    const { climber, level } = this;
    const events = stepClimber(climber, this.readInput(), level, this.clock, dt);
    this.clock += dt;
    this.peak = Math.max(this.peak, climber.h);

    if (events.jumped) this.puffs.explode(6, climber.x, -climber.h);
    if (events.landed) {
      this.landPose = LAND_POSE_SECONDS;
      this.puffs.explode(10, climber.x, -climber.h);
    }
    if (this.finished) return;
    if (climber.standingOn === level.length - 1) {
      this.finished = true;
      this.announceQuick(null);
      this.listeners.onFinish(this.clock);
      return;
    }
    if (climber.standingOn === 0) {
      this.openRound("RETURN");
      return;
    }
    const left = Math.ceil(this.nextQuickAt - this.clock);
    // Never interrupt a jump: the round waits for the feet to be on a ledge.
    if (left <= 0 && climber.standingOn !== null) this.openRound("QUICK");
    else this.announceQuick(left <= ROUND.quickWarning ? Math.max(1, left) : null);
  }

  private fly(flight: Flight, dt: number) {
    const { climber } = this;
    const target = this.level[flight.to];
    const targetX = platformX(target, this.clock);
    flight.elapsed += dt;
    const t = Math.min(1, flight.elapsed / FLIGHT.seconds);
    const before = climber.h;
    climber.x = Phaser.Math.Linear(flight.fromX, targetX, t);
    climber.h = Phaser.Math.Linear(flight.fromH, target.h, t) + 4 * FLIGHT.arc * t * (1 - t);
    climber.vh = dt > 0 ? (climber.h - before) / dt : 0;
    climber.facing = targetX >= flight.fromX ? 1 : -1;
    climber.standingOn = null;
    if (t < 1) return;
    // jumpHeld: a jump key still down from before the questions must not fire on touchdown.
    Object.assign(climber, { x: targetX, h: target.h, vx: 0, vh: 0, standingOn: flight.to, coyote: 0, buffered: 0, jumpHeld: true });
    this.flight = null;
    this.peak = target.h;
    this.landPose = LAND_POSE_SECONDS;
    this.puffs.explode(16, climber.x, -climber.h);
  }

  update(_time: number, deltaMs: number) {
    // A long stall (tab hidden, slow phone) must not become one giant step through a ledge.
    const dt = Math.min(deltaMs / 1000, 1 / 20);
    if (this.flight) this.fly(this.flight, dt);
    else if (!this.round) this.climb(dt);

    const meters = Math.floor(Math.min(this.climber.h, this.level[this.level.length - 1].h) / PIXELS_PER_METER);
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

    const progress = Math.min(1, climber.h / this.level[this.level.length - 1].h);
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

    const floor = this.level.reduce((best, p) => (p.h <= climber.h + 1 && p.h > best && Math.abs(climber.x - platformX(p, this.clock)) <= p.half ? p.h : best), 0);
    const gap = Math.min(1, (climber.h - floor) / 320);
    this.shadow.setPosition(climber.x, -floor + 5).setScale(1.5 - gap * 0.7, 0.32 - gap * 0.14).setAlpha(0.5 - gap * 0.38);

    const top = this.viewY - VIEW.height / 2;
    for (const { image, speed, drift } of this.flakes) {
      image.x = Phaser.Math.Wrap(image.x + drift * dt, -20, VIEW.width + 20);
      image.y = Phaser.Math.Wrap(image.y + speed * dt, top - 20, top + VIEW.height + 20);
    }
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
    if (platform.move) this.movers.push({ platform, parts });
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
