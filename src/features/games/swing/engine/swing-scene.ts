// Draws one climb with three.js, through the games' stage. Knows nothing about React or the LMS: controls in, events out through callbacks.
import { WUKONG_PARTS, WukongView } from "@/features/games/swing/engine/wukong-view";
import type { Aim, SwingControls } from "@/features/games/swing/engine/swing-controls";
import { CHUNK, PIXELS_PER_METER, createCliff, type Point } from "@/features/games/swing/engine/swing-map";
import { STEP, type Climber, type Hand } from "@/features/games/swing/engine/swing-physics";
import { SwingRun, type Phase, type SwingResume, type SwingRound } from "@/features/games/swing/engine/swing-run";
import { clamp, type Emitter, type Stage, type View } from "@/features/games/stage";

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
/** How high the part of the cliff on screen is, for a window that is `aspect` times as wide as high. */
export const viewHeight = (aspect: number) => 1 / Math.max(Math.min(1 / VIEW.height, aspect / VIEW.minWidth), aspect / CHUNK.width);
/** The sky stands this far behind the cliff and the sea in between, each a little larger so its edges never show. */
const FAR = { sky: -1700, sea: -500, grow: 1.12 } as const;
/** The camera steps this far aside with the climber and looks back at him: sky, sea and rock slide apart. */
const LEAN = { side: 130, up: 80, ease: 2 } as const;
const DEPTH = { sky: 0, sea: 1, cliff: 2, climber: 3, water: 4, splash: 5, ring: 6, vignette: 7 } as const;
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

export class SwingScene {
  readonly run: SwingRun;
  private wukong!: WukongView;
  /** One picture per chunk on screen, moved to whichever chunk comes into view. */
  private cliffs = new Map<number, View>();
  private dusk!: View;
  private night!: View;
  private sea!: View;
  private waves: View[] = [];
  private rings: View[] = [];
  private drops!: Emitter;
  private stage!: Stage;
  private clock = 0;
  private readonly lean = { x: 0, y: 0 };
  private still = false;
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
    this.run = new SwingRun(createCliff(seed), resume);
    this.controls = controls;
    this.listeners = listeners;
    controls.onAway = () => this.run.hangOn();
  }

  /** Fetches the pictures, builds the scene and starts the frames. */
  async open(stage: Stage) {
    this.stage = stage;
    const names = [...Array.from({ length: CHUNK.count }, (_, i) => `chunk-${i}`), ...WUKONG_PARTS, "dusk", "night", "sea"];
    await stage.load(names.map((key) => ({ key, url: url(key) })));
    // Left while the pictures were on their way.
    if (stage.closed) return;
    this.create();
    stage.start((deltaMs) => this.advance(Math.min(LONGEST_FRAME, deltaMs / 1000)));
  }

  private create() {
    this.still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.dusk = this.stage.image(0, 0, "dusk").setDepth(DEPTH.sky).setZ(FAR.sky);
    this.night = this.stage.image(0, 0, "night").setDepth(DEPTH.sky).setZ(FAR.sky);
    this.sea = this.stage.image(0, 0, "sea").setOrigin(0.5, 1).setDepth(DEPTH.sea).setZ(FAR.sea);
    this.water();
    this.wukong = new WukongView(this.stage, DEPTH.climber, this.run.cliff.surfaceAt);
    this.stage.paint("ring", 80, 80, (context) => {
      context.arc(40, 40, 30, 0, Math.PI * 2);
      context.lineWidth = 2.5;
      context.strokeStyle = "rgba(255,255,255,.9)";
      context.stroke();
    });
    this.rings = [0, 1].map(() => this.stage.image(0, 0, "ring").setDepth(DEPTH.ring).setVisible(false));
    this.stage.vignette(0x0b1830, DEPTH.vignette);
    this.before = this.run.climber;
    this.view = this.wantedView();
    this.draw(0);
    this.listeners.onReady();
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
    const { x, y } = this.stage.toWorld(screen.x, screen.h);
    return { x, h: -y };
  }

  private get viewWidth() {
    return this.stage.visible.width;
  }

  private get viewHeight() {
    return this.stage.visible.height;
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
      x: clamp(climber.x, halfWidth, Math.max(halfWidth, CHUNK.width - halfWidth)),
      h: Math.max(climber.h + this.viewHeight * lift, halfHeight - this.deepest),
    };
  }

  private tell() {
    const { run, told, listeners } = this;
    for (const event of run.takeEvents()) {
      if (event.type === "round") listeners.onRound(event.kind);
      else if (event.type === "splash") this.drops.explode(40, run.climber.x, 0);
      else if (!this.still) this.stage.shake(0.26, 0.012 * this.viewWidth);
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
    view.h = clamp(view.h, climber.h - this.viewHeight * 0.3, climber.h + this.viewHeight * 0.3);
    view.h = Math.max(view.h, this.viewHeight / 2 - this.deepest);

    const { viewWidth, viewHeight } = this;
    this.clock += seconds;
    this.stage.centerOn(view.x, -view.h);
    const speed = { x: seconds > 0 ? (run.climber.x - this.before.x) / STEP : 0, h: seconds > 0 ? (run.climber.h - this.before.h) / STEP : 0 };
    const ease = seconds === 0 ? 1 : 1 - Math.exp(-seconds * LEAN.ease);
    this.lean.x += ((this.still ? 0 : clamp(speed.x / 900, -1, 1) * LEAN.side) - this.lean.x) * ease;
    this.lean.y += ((this.still ? 0 : clamp(speed.h / 900, -1, 1) * LEAN.up) - this.lean.y) * ease;
    this.stage.lean(this.lean.x, this.lean.y);
    const top = -view.h - viewHeight / 2;
    for (const sky of [this.dusk, this.night]) sky.setPosition(view.x, -view.h).setDisplaySize(viewWidth * FAR.grow, viewHeight * FAR.grow);
    this.night.setAlpha((1 - Math.cos((2 * Math.PI * Math.max(0, view.h)) / DAY)) / 2);
    this.sea.setPosition(view.x, top + viewHeight + clamp(view.h, 0, SEA_SINKS) * 0.05).setScale((viewWidth * FAR.grow) / this.sea.width);
    this.placeCliffs(-top - viewHeight, -top);
    for (const [index, wave] of this.waves.entries()) wave.tilePositionX += seconds * (index ? -14 : 22);

    this.wukong.update(climber, run.phase === "climb" ? this.aim() : null, seconds);
    for (const [index, ring] of this.rings.entries()) {
      const hand = index ? climber.right : climber.left;
      ring.setVisible(run.phase === "grab").setPosition(hand.x, -hand.h).setScale(1 + 0.12 * Math.sin(this.clock / 0.18));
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
      const image = spare.pop()?.[1].setTexture(this.stage.picture(texture)) ?? this.stage.image(0, 0, texture).setOrigin(0, 1).setDepth(DEPTH.cliff);
      this.cliffs.set(k, image.setPosition(0, -(CHUNK.bottom + k * CHUNK.height)).setDisplaySize(CHUNK.width, CHUNK.height));
    }
    for (const [, image] of spare) image.destroy();
  }

  /** The sea in front of the rocks: two see-through bands that drift past each other. */
  private water() {
    const width = 512;
    this.stage.paint("water", width, WATER_HEIGHT, (context) => {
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
    });
    this.waves = [0, 1].map((index) => this.stage.tileSprite(CHUNK.width / 2, index * 16 - 8, CHUNK.width + 200, WATER_HEIGHT, "water").setOrigin(0.5, 0).setDepth(index ? DEPTH.water : DEPTH.cliff + 0.5).setAlpha(index ? 0.85 : 0.7));
    this.drops = this.stage.particles(0, 0, { tint: 0xcfe3f5, speed: { min: 160, max: 460 }, angle: { min: 235, max: 305 }, gravityY: 1100, lifespan: 900, scale: { start: 0.3, end: 0.06 }, alpha: { start: 0.9, end: 0 }, emitting: false }).setDepth(DEPTH.splash);
  }
}
