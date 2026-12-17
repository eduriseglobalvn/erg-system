// Draws one climb with Phaser. Knows nothing about React or the LMS: controls in, events out through callbacks.
import * as Phaser from "phaser";

import { WUKONG_PARTS, WukongView } from "@/features/games/swing/engine/wukong-view";
import type { Aim, SwingControls } from "@/features/games/swing/engine/swing-controls";
import { CHUNK, PIXELS_PER_METER, createCliff, type Point } from "@/features/games/swing/engine/swing-map";
import { STEP, type Climber, type Hand } from "@/features/games/swing/engine/swing-physics";
import { SwingRun, type Phase, type SwingResume, type SwingRound } from "@/features/games/swing/engine/swing-run";

export type SwingEvents = {
  onReady: () => void;
  onHeight: (meters: number) => void;
  onHearts: (hearts: number, shield: boolean) => void;
  /** Everything stands still until `finishRound` is called with the number of right answers. */
  onRound: (kind: SwingRound) => void;
  /** Seconds until the next quick round while it is announced, otherwise null. */
  onQuickIn: (seconds: number | null) => void;
  onPhase: (phase: Phase) => void;
  /** The highest meters reached, each time it goes up. */
  onBest: (meters: number) => void;
};

/** The whole view is this high; a narrow screen shows more height instead of less width. */
const VIEW = { height: 1100, minWidth: 1400 } as const;
const DEPTH = { sky: 0, sea: 1, cliff: 2, climber: 3, water: 4, splash: 5, ring: 6 } as const;
/** The sea sinks out of the picture over the first meters, then stays gone. */
const SEA_SINKS = 20 * PIXELS_PER_METER;
/** Day turns to night and back once in this many pixels of height. */
const DAY = 200 * PIXELS_PER_METER;
/** Longer frames are cut: after a hidden tab the climb goes on where it was. */
const LONGEST_FRAME = 0.1;
const WATER_HEIGHT = 420;

const assetUrls = import.meta.glob<string>("../assets/*.webp", { eager: true, query: "?url", import: "default" });
const url = (name: string) => assetUrls[`../assets/${name}.webp`];

const part = (from: number, to: number, share: number) => from + (to - from) * share;
const handBetween = (from: Hand, to: Hand, share: number): Hand => ({ ...to, x: part(from.x, to.x, share), h: part(from.h, to.h, share) });
const between = (from: Climber, to: Climber, share: number): Climber => ({
  ...to,
  x: part(from.x, to.x, share),
  h: part(from.h, to.h, share),
  left: handBetween(from.left, to.left, share),
  right: handBetween(from.right, to.right, share),
});

export class SwingScene extends Phaser.Scene {
  readonly run: SwingRun;
  private wukong!: WukongView;
  /** One picture per chunk on screen, moved to whichever chunk comes into view. */
  private cliffs = new Map<number, Phaser.GameObjects.Image>();
  private dusk!: Phaser.GameObjects.Image;
  private night!: Phaser.GameObjects.Image;
  private sea!: Phaser.GameObjects.Image;
  private waves: Phaser.GameObjects.TileSprite[] = [];
  private rings: Phaser.GameObjects.Arc[] = [];
  private drops!: Phaser.GameObjects.Particles.ParticleEmitter;
  private rest = 0;
  /** The climber one step ago: what is drawn lies between it and the newest, so motion is even at any frame rate. */
  private before!: Climber;
  private view: Point = { x: 0, h: 0 };
  private told = { height: -1, best: -1, hearts: "", quick: null as number | null, phase: "" };
  private readonly controls: SwingControls;
  /** Where on the wall the last touch landed. */
  private pinned: { aim: Aim; at: Point } | null = null;
  private readonly listeners: SwingEvents;

  constructor(controls: SwingControls, listeners: SwingEvents, seed: number, resume?: SwingResume) {
    super("swing");
    this.run = new SwingRun(createCliff(seed), resume);
    this.controls = controls;
    this.listeners = listeners;
    controls.onAway = () => this.run.hangOn();
  }

  preload() {
    for (let i = 0; i < CHUNK.count; i += 1) this.load.image(`chunk-${i}`, url(`chunk-${i}`));
    for (const part of WUKONG_PARTS) this.load.image(part, url(part));
    for (const picture of ["dusk", "night", "sea"]) this.load.image(picture, url(picture));
  }

  create() {
    this.dusk = this.add.image(0, 0, "dusk").setOrigin(0).setDepth(DEPTH.sky);
    this.night = this.add.image(0, 0, "night").setOrigin(0).setDepth(DEPTH.sky);
    this.sea = this.add.image(0, 0, "sea").setOrigin(0.5, 1).setDepth(DEPTH.sea);
    this.water();
    this.wukong = new WukongView(this, DEPTH.climber, this.run.cliff.surfaceAt);
    this.rings = [0, 1].map(() => this.add.circle(0, 0, 30).setStrokeStyle(2.5, 0xffffff, 0.9).setDepth(DEPTH.ring).setVisible(false));
    this.before = this.run.climber;
    this.view = this.wantedView();
    this.draw(0);
    this.listeners.onReady();
  }

  update(_time: number, delta: number) {
    this.advance(Math.min(LONGEST_FRAME, delta / 1000));
  }

  /** Runs the climb for some seconds and draws the result. */
  advance(seconds: number) {
    this.rest += seconds;
    const { controls, run } = this;
    let jump = controls.takeJump() && run.phase === "climb";
    while (this.rest >= STEP) {
      this.rest -= STEP;
      this.before = run.climber;
      run.step({ left: controls.left, right: controls.right, jump, aim: this.aim(), tapped: "screen" in controls.aim && controls.aim.pinned });
      jump = false;
    }
    this.tell();
    this.draw(seconds);
  }

  finishRound(correct: number): number {
    const meters = this.run.finishRound(correct);
    this.tell();
    return meters;
  }

  private aim(): Point {
    const { aim } = this.controls;
    const { climber } = this.run;
    if ("offset" in aim) return { x: climber.x + aim.offset.x, h: climber.h + aim.offset.h };
    if (aim.pinned) {
      if (this.pinned?.aim !== aim) this.pinned = { aim, at: this.onWall(aim.screen) };
      return this.pinned.at;
    }
    return this.onWall(aim.screen);
  }

  private onWall(screen: Point): Point {
    const perPixel = this.viewWidth / Math.max(1, this.scale.canvas.clientWidth);
    return { x: this.view.x - this.viewWidth / 2 + screen.x * perPixel, h: this.view.h + this.viewHeight / 2 - screen.h * perPixel };
  }

  private get zoom() {
    const { width, height } = this.scale;
    return Math.max(Math.min(height / VIEW.height, width / VIEW.minWidth), width / CHUNK.width);
  }

  private get viewWidth() {
    return this.scale.width / this.zoom;
  }

  private get viewHeight() {
    return this.scale.height / this.zoom;
  }

  /** How far under the sea line the picture may go. */
  private get deepest() {
    return this.run.phase === "question" ? WATER_HEIGHT + 60 : 110;
  }

  private wantedView(climber: Climber = this.run.climber): Point {
    const halfWidth = this.viewWidth / 2;
    const halfHeight = this.viewHeight / 2;
    // The question covers the lower part: the climber goes up into the free part.
    const lift = this.run.phase === "question" ? -0.2 : 0.08;
    return {
      x: Phaser.Math.Clamp(climber.x, halfWidth, Math.max(halfWidth, CHUNK.width - halfWidth)),
      h: Math.max(climber.h + this.viewHeight * lift, halfHeight - this.deepest),
    };
  }

  private tell() {
    const { run, told, listeners } = this;
    for (const event of run.takeEvents()) {
      if (event.type === "round") listeners.onRound(event.kind);
      else if (event.type === "splash") this.drops.explode(40, run.climber.x, 0);
      else this.cameras.main.shake(260, 0.006);
    }
    const height = Math.floor(run.meters);
    if (height !== told.height) listeners.onHeight((told.height = height));
    const best = Math.floor(run.best);
    if (best !== told.best) listeners.onBest((told.best = best));
    const hearts = `${run.hearts}${run.shield}`;
    if (hearts !== told.hearts) {
      told.hearts = hearts;
      listeners.onHearts(run.hearts, run.shield);
    }
    if (run.quickIn !== told.quick) listeners.onQuickIn((told.quick = run.quickIn));
    if (run.phase !== told.phase) listeners.onPhase((told.phase = run.phase) as Phase);
  }

  private draw(seconds: number) {
    const { run, view } = this;
    const climber = between(this.before, run.climber, this.rest / STEP);
    const want = this.wantedView(climber);
    const follow = 1 - Math.exp(-7 * seconds);
    view.x += (want.x - view.x) * follow;
    view.h += (want.h - view.h) * follow;
    // A fall or a launch is faster than the camera: the climber never leaves the picture.
    view.h = Phaser.Math.Clamp(view.h, climber.h - this.viewHeight * 0.3, climber.h + this.viewHeight * 0.3);
    view.h = Math.max(view.h, this.viewHeight / 2 - this.deepest);

    const { zoom, viewWidth, viewHeight } = this;
    const camera = this.cameras.main;
    camera.setZoom(zoom);
    camera.centerOn(view.x, -view.h);
    const left = view.x - viewWidth / 2;
    const top = -view.h - viewHeight / 2;
    for (const sky of [this.dusk, this.night]) sky.setPosition(left, top).setDisplaySize(viewWidth, viewHeight);
    this.night.setAlpha((1 - Math.cos((2 * Math.PI * Math.max(0, view.h)) / DAY)) / 2);
    this.sea.setPosition(view.x, top + viewHeight + Phaser.Math.Clamp(view.h, 0, SEA_SINKS) * 0.05).setScale(viewWidth / this.sea.width);
    this.placeCliffs(-top - viewHeight, -top);
    for (const [index, wave] of this.waves.entries()) wave.tilePositionX += seconds * (index ? -14 : 22);

    this.wukong.update(climber, run.phase === "climb" ? this.aim() : null, seconds);
    for (const [index, ring] of this.rings.entries()) {
      const hand = index ? climber.right : climber.left;
      ring.setVisible(run.phase === "grab").setPosition(hand.x, -hand.h).setScale(1 + 0.12 * Math.sin(this.time.now / 180));
    }
  }

  /** Shows the chunks between two heights, plus one either side; pictures that leave the view are reused. */
  private placeCliffs(bottom: number, top: number) {
    const from = Math.max(0, Math.floor((bottom - CHUNK.bottom) / CHUNK.height) - 1);
    const to = Math.floor((top - CHUNK.bottom) / CHUNK.height) + 1;
    const spare = [...this.cliffs].filter(([k]) => k < from || k > to);
    for (const [k] of spare) this.cliffs.delete(k);
    for (let k = from; k <= to; k += 1) {
      if (this.cliffs.has(k)) continue;
      const texture = `chunk-${this.run.cliff.chunkAt(k)}`;
      const image = spare.pop()?.[1].setTexture(texture) ?? this.add.image(0, 0, texture).setOrigin(0, 1).setDepth(DEPTH.cliff);
      this.cliffs.set(k, image.setPosition(0, -(CHUNK.bottom + k * CHUNK.height)).setDisplaySize(CHUNK.width, CHUNK.height));
    }
    for (const [, image] of spare) image.destroy();
  }

  /** The sea in front of the rocks: two see-through bands that drift past each other. */
  private water() {
    const width = 512;
    const texture = this.textures.createCanvas("water", width, WATER_HEIGHT);
    if (texture) {
      const context = texture.getContext();
      const fill = context.createLinearGradient(0, 0, 0, WATER_HEIGHT);
      fill.addColorStop(0, "rgba(54,96,140,.62)");
      fill.addColorStop(0.35, "rgba(16,44,76,.88)");
      fill.addColorStop(1, "rgba(9,27,50,.97)");
      context.fillStyle = fill;
      context.beginPath();
      context.moveTo(0, WATER_HEIGHT);
      const surface = (x: number) => 9 + 4 * Math.sin((x / width) * Math.PI * 4) + 2.5 * Math.sin((x / width) * Math.PI * 10);
      for (let x = 0; x <= width; x += 4) context.lineTo(x, surface(x));
      context.lineTo(width, WATER_HEIGHT);
      context.fill();
      context.strokeStyle = "rgba(255,205,170,.5)";
      context.lineWidth = 1.5;
      context.beginPath();
      for (let x = 0; x <= width; x += 4) context.lineTo(x, surface(x));
      context.stroke();
      texture.refresh();
    }
    this.waves = [0, 1].map((index) => this.add.tileSprite(CHUNK.width / 2, index * 16 - 8, CHUNK.width + 200, WATER_HEIGHT, "water").setOrigin(0.5, 0).setDepth(index ? DEPTH.water : DEPTH.cliff + 0.5).setAlpha(index ? 0.85 : 0.7));
    const drop = this.textures.createCanvas("drop", 12, 12);
    if (drop) {
      const context = drop.getContext();
      context.fillStyle = "white";
      context.arc(6, 6, 5, 0, Math.PI * 2);
      context.fill();
      drop.refresh();
    }
    this.drops = this.add.particles(0, 0, "drop", { tint: 0xcfe3f5, speed: { min: 160, max: 460 }, angle: { min: 235, max: 305 }, gravityY: 1100, lifespan: 900, scale: { start: 1, end: 0.2 }, alpha: { start: 0.9, end: 0 }, emitting: false }).setDepth(DEPTH.splash);
  }
}
