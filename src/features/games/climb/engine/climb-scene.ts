// Draws the climb with three.js, through climb-stage.ts. Knows nothing about React or the LMS: data in through the config, events out through callbacks.
import { ARROW, arrowAt, arrowFrom, arrowHit, BALL_RADIUS, beamState, BOLT, boltState, crackState, fadeState, ghostShown, hazardEffect, hazardHit, headBumps, ICICLE, icicleAt, JETS, lavaBack, lavaLevel, lavaStart, lightRadius, logAt, MUD, mudAt, outOfFences, sawAt, SINK, sinkStep, SNOW, snowHits, snowLoad, snowSpots, spiderAt, SPORE, sporeState, THROWER, throwerAt, touches, WASH, windAt, windPush, type Hazard, type Lava } from "@/features/games/climb/engine/climb-hazards";
import { ballComes, edgeMark, type View as Sight } from "@/features/games/climb/engine/climb-edge";
import { flowAt, PIXELS_PER_METER, stageTempo, WATER, WIDEN, widenX, type ClimbMap, type Column, type LevelPlatform } from "@/features/games/climb/engine/climb-level";
import { addKnight, ART_SCALE, BODY_SCALE, LOOKS, poseKnight } from "@/features/games/climb/engine/climb-knight";
import { ClimbMate } from "@/features/games/climb/engine/climb-mate";
import { CLIMB, createClimber, mirrored, platformX, stepClimber, type ClimbInput, type Climber } from "@/features/games/climb/engine/climb-physics";
import { landingLedge, launchMeters, repeats, ROUND, type RoundKind } from "@/features/games/climb/engine/climb-rounds";
import { ROPE, ropeCatches, ropeCeiling, type MateState, type RopeLink, type RopeMate, type RopeMessage } from "@/features/games/climb/engine/climb-rope";
import { artUrl, SKINS } from "@/features/games/climb/engine/climb-skins";
import { clamp, DOT, lerp, wrap, type Dots, type Emitter, type Stage, type View } from "@/features/games/climb/engine/climb-stage";

/** The part of the world on screen: narrower than the world, so the camera follows the climber to the sides. */
export const SEEN = { width: 1700, height: (720 * 1700) / 1280 };

export type ClimbEvents = {
  onReady: () => void;
  onHeight: (meters: number) => void;
  onFinish: (seconds: number) => void;
  /** The climb is on hold until `finishRound` is called with the number of right answers. `again`: the same round once more, none was right. */
  onRound: (kind: RoundKind, again?: boolean) => void;
  /** Seconds until the next QUICK round while it is announced, otherwise null. */
  onQuickIn: (seconds: number | null) => void;
  onHearts: (hearts: number, shield: boolean) => void;
  /** The player touched a heart on the map: taken, or left there because the hearts are full. */
  onHeartTouch?: (taken: boolean) => void;
  /** Roped mode: what the player should know about the rope right now. */
  onRope?: (notice: RopeNotice | null) => void;
};

export type RopeNotice = "waitStart" | "waitTop" | "taut" | "hanging" | "pull" | "carried" | "carrying";

type Action = keyof ClimbInput | "pull";
/** By where the key is on the keyboard, whatever the layout types with it. */
export const KEYS: Record<Action, string[]> = { left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], jump: ["Space", "ArrowUp", "KeyW"], pull: ["ArrowDown", "KeyS"] };

/** Where a player goes on after a reload of the page. */
export type ClimbResume = {
  meters: number;
  hearts: number;
  /** The round that was open. */
  round?: RoundKind;
  /** That round was answered without one right answer. */
  again?: boolean;
  /** Right answers of opening questions that were answered but not paid out yet. */
  opening?: number;
};

/** `rope` ties this climber to the mates on other screens; `board` starts on the back of one of them, if they are ahead. */
/** `stage`: how many summits the player has already reached; obstacles speed up with it. */
export type ClimbSetup = { resume?: ClimbResume; rope?: RopeLink; board?: boolean; stage?: number };

/** What the teacher sees this player do. */
export type ClimbActivity = "climbing" | "hanging" | "idle";
/** Seconds without moving before the teacher is told. */
const IDLE_SECONDS = 20;

/** The player is carried by a launch instead of by the movement rules: first into the catapult (`load` seconds), then to the ledge. */
type Flight = { fromX: number; fromH: number; viaX: number; viaH: number; load: number; to: number; elapsed: number };

const DEPTH = { backdrop: 0, rope: 1, ledge: 2, shadow: 3, halo: 3.5, prop: 4, mate: 4.5, player: 5, front: 6, puff: 7, snow: 8, dark: 9, glow: 10, vignette: 11 } as const;
/** Pivot of the arm above the ground, the arm's length to its bowl and its angles, at the drawn scale. */
const CATAPULT = { scale: 1.3, pivot: 123, arm: 140, loaded: 0.6, fired: 0.95, swing: 0.16 } as const;
const BRIDGE_POST = 98;
/** The ropes hang from "somewhere above": they fade out before their end shows. */
const ROPE_LENGTH = 620;
/** The drifting dust floats in depth: from this far behind the climb to this near in front of it. */
const DUST = { count: 64, deep: 1300, close: 900 } as const;
/** The scenery stands this far behind the climb, a little larger so its edges never show. */
const BACKDROP = { z: -1700, grow: 1.08 } as const;
/** The camera steps this far aside with a run and a jump, and looks back at the climber: far and near slide apart. */
const LEAN = { side: 120, up: 60, ease: 2.2 } as const;
/** Shafts of light fall through the air between the scenery and the climb: how many, how far back, how slanted and how bright. */
const SHAFTS = { count: 4, z: -900, slant: 0.42, alpha: 0.13 } as const;
/** Seconds a taken heart flies up and fades. */
const HEART_POP = 0.38;
const BACKDROP_WIDTH = 1400 * WIDEN;
/** How much of the world is visible under the ground line. */
const GROUND_MARGIN = 118;
const START_X = widenX(520);
const LAND_POSE_SECONDS = 0.09;
const FLIGHT = { seconds: 1.2, arc: 170 } as const;
/** In a gust the drifting dust becomes streaks: this fast, this much longer. */
const GUST = { speed: 1300, stretch: 7 } as const;
/** A column of water is drawn in pieces of this height, a whole number of its picture: one tall strip would be too large a texture for a phone. */
const COLUMN_PIECE = 600;
/** Pixels per second the picture of falling water runs at. */
const STREAM_SPEED = 900;
/** The cog that drives a turning ledge: how far its axle is under the top, and its size. */
const COG = { drop: 86, radius: 52 } as const;
/** Seconds between the pieces of a ball's trail, and how large the arrow for a ball from off screen is. */
const BALL_TRAIL = { gap: 0.05, pieces: 3 } as const;
const MARK_SIZE = 96;
/** Under its picture the lava goes on in the colour of the picture's lower edge; the picture drifts this far to each side. */
const LAVA_VIEW = { deep: 0xb91d14, drift: 40 } as const;
/** Pixels of the picture of the dark, the share of its radius that is fully lit, the size of the black around it, and half the distance between the eyes of a bat. */
const DARK = { size: 256, lit: 0.55, around: 3000, eyes: 9 } as const;

type Flake = { x: number; y: number; z: number; size: number; alpha: number; speed: number; drift: number };

export class ClimbScene {
  /** Written by the on-screen buttons, merged with the keyboard. */
  readonly touch: Record<Action, boolean> = { left: false, right: false, jump: false, pull: false };

  private climber: Climber = createClimber(0);
  private clock = 0;
  private finished = false;
  private lastMeters = -1;
  private landPose = 0;
  private round: RoundKind | null = null;
  private flight: Flight | null = null;
  /** The open round is being repeated: roped mates go on without this player. */
  private again = false;
  private hearts: number = ROUND.hearts;
  private shield = false;
  /** Seconds in which nothing hurts. */
  private safe = 0;
  /** Seconds in which left and right are swapped. */
  private dizzy = 0;
  /** The ledge a fall is measured from, and where the catapult shoots back to. */
  private lastLedge = 0;
  /** This fall was already asked about: it goes on until something catches the player. */
  private fallAsked = false;
  /** Cracked ledges and pressure plates: the clock when somebody stepped on them. */
  private readonly stepped = new Map<number, number>();
  /** Snowy ledges: the clock when a head bumped them, and which load came loose. */
  private readonly bumped = new Map<number, { at: number; spot: number }>();
  private readonly snowViews: { index: number; spots: number[]; views: View[] }[] = [];
  private readonly taken = new Set<number>();
  /** Hearts the player stands in without taking them. */
  private readonly touching = new Set<number>();
  /** Only on the volcano. */
  private lava: Lava | null = null;
  private lavaView: { deep: View; top: View; sparks: Emitter; under: number } | null = null;
  /** The clock when a crystal of a dark cave was touched last. */
  private litAt: number | undefined;
  /** The dark around the light: the picture with the hole, and what covers the rest of the screen. */
  private darkView: { hole: View; sides: View[] } | null = null;
  private nextQuickAt = 0;
  /** Until then a deep fall asks nothing. */
  private nextFallAt = 0;
  private quickIn: number | null = null;
  private viewY = 0;
  private viewX = SEEN.width / 2;
  /** The part of the world on screen, updated every frame. */
  private readonly view: Sight = { x: 0, y: 0, width: SEEN.width, height: SEEN.height };
  private player!: View;
  private shadow!: View;
  private backdrop!: View;
  private puffs!: Emitter;
  private bubble!: View;
  /** Circle the head of a dizzy player. */
  private daze: View[] = [];
  /** Tells a dizzy player why the keys feel wrong. */
  private dazeLabel!: View;
  /** Points where the wind will blow; only on a windy map. */
  private gustArrow: View | null = null;
  private catapult!: { body: View; arm: View; direction: 1 | -1; firedFor: number };
  private ledgeViews: View[] = [];
  private heartViews: View[] = [];
  /** Moves one obstacle or conveyor to where the clock says it is. */
  private hazardViews: (() => void)[] = [];
  private movers: { platform: LevelPlatform; parts: { object: { x: number }; offset: number }[] }[] = [];
  private flakes: Flake[] = [];
  private dust!: Dots;
  private keys: Stage["keys"] | null = null;
  private stage!: Stage;
  private backdropOffset = 0;
  /** Hearts that were just taken. */
  private pops: { view: View; scale: number; y: number; age: number }[] = [];
  private heartGlows: View[] = [];
  private vignette!: View;
  private shafts: View[] = [];
  private readonly lean = { x: 0, y: 0 };
  private still = false;

  /** Seconds without input on a ledge. */
  private idle = 0;
  private startedAt = 0;
  /** Roped mode only, by player id. */
  private readonly mates = new Map<string, ClimbMate>();
  /** The mate whose rope holds this player, and the one who carries them. */
  private anchor: string | null = null;
  private carrier: string | null = null;
  /** Since when this player looks for a mate to ride on. */
  private boardingSince: number | null = null;
  /** Right answers of the opening questions, and since when they wait for the mates'. */
  private opening: number | null = null;
  private waitingSince: number | null = null;
  private tautFor = 0;
  private sent = { key: "", ago: 0 };
  private notice: RopeNotice | null = null;

  private readonly map: ClimbMap;
  private readonly skin: (typeof SKINS)[ClimbMap["id"]];
  /** Every ledge to stand on: the path first, so path indexes are valid here too. The sinking ones are this player's own: their height changes. */
  private readonly level: readonly LevelPlatform[];
  private readonly heights: readonly number[];
  private readonly summit: number;
  private readonly listeners: ClimbEvents;
  private readonly setup: ClimbSetup;
  private readonly rope: RopeLink | null;

  constructor(map: ClimbMap, listeners: ClimbEvents, setup: ClimbSetup) {
    this.map = map;
    this.skin = SKINS[map.id];
    this.level = [...map.path, ...map.side].map((ledge) => (ledge.sinks ? { ...ledge } : ledge));
    this.heights = this.level.map((ledge) => ledge.h);
    this.summit = map.path.length - 1;
    this.listeners = listeners;
    this.setup = setup;
    this.rope = setup.rope ?? null;
  }

  /** Obstacles run on their own clock, faster on later stages. */
  private get tempo() {
    return stageTempo(this.setup.stage ?? 0);
  }

  private get hazardClock() {
    return this.clock * this.tempo;
  }

  private startXOf(look: number) {
    return START_X - look * 130 * WIDEN;
  }

  /** Fetches the pictures, builds the scene and starts the frames. */
  async open(stage: Stage) {
    this.stage = stage;
    const { knight, ...pictures } = this.skin.art;
    const frame = { w: knight.w, h: knight.h };
    await stage.load([
      ...["backdrop", "rope", ...Object.keys(pictures)].map((key) => ({ key, url: artUrl(this.map.id, key) })),
      ...(this.rope ? ["knight", "knight-2"] : ["knight"]).map((key) => ({ key, url: artUrl(this.map.id, key), frame })),
    ]);
    // Left while the pictures were on their way.
    if (stage.closed) return;
    this.create();
    stage.start((deltaMs) => this.update(0, deltaMs));
  }

  private create() {
    this.still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.backdrop = this.stage.image(0, 0, "backdrop").setDepth(DEPTH.backdrop).setZ(BACKDROP.z);
    this.backdrop.setScale((BACKDROP_WIDTH * BACKDROP.grow) / this.backdrop.width);
    this.makeBeam();
    this.makeBallMarks();
    this.level.forEach((platform) => this.addPlatform(platform));
    this.map.hazards.forEach((hazard) => this.addHazard(hazard));
    this.map.streams?.forEach((column) => this.addColumn("stream", column, -STREAM_SPEED));
    this.map.bubbles?.forEach((column) => this.addColumn("bubbles", column, WATER.bubble));
    // A soft light behind every heart, so it is found from afar.
    this.heartGlows = this.map.hearts.map(({ x, h }) => this.stage.image(x, -h, "dot").setTint(0xff5f86).setGlow().setDepth(DEPTH.halo));
    this.heartViews = this.map.hearts.map(({ x, h }) => this.prop("heart", x, h).setScale(ART_SCALE * 0.8));
    if (this.map.lava) this.addLava();
    if (this.map.crystals) this.addDark(this.map.crystals);
    this.catapult = { body: this.prop("catapult", 0, 0).setScale(ART_SCALE * CATAPULT.scale), arm: this.prop("catapult-arm", 0, 0).setScale(ART_SCALE * CATAPULT.scale), direction: 1, firedFor: 0 };

    this.shadow = this.stage.image(0, 0, "dot").setTint(this.skin.shadow).setDepth(DEPTH.shadow);
    const ids = this.rope ? [this.rope.me, ...this.rope.mates.map(({ id }) => id)].sort() : [];
    const look = this.rope ? ids.indexOf(this.rope.me) : 0;
    this.player = addKnight(this.stage, look, DEPTH.player);
    if (this.rope) this.setMates(this.rope.mates);
    this.bubble = this.stage.image(0, 0, "dot").setTint(0x7fd4ff).setScale(2.9 * BODY_SCALE).setAlpha(0.28).setDepth(DEPTH.front);
    this.daze = [0, 1, 2].map(() => this.stage.image(0, 0, "dot").setTint(0xc9ff5a).setScale(0.22).setDepth(DEPTH.front));
    this.dazeLabel = this.stage.text("Đảo phím!", 24).setOrigin(0.5, 1).setDepth(DEPTH.front).setVisible(false);
    if (this.map.wind) this.gustArrow = this.prop("gust", 0, 0).setDepth(DEPTH.snow);
    this.puffs = this.stage
      .particles(0, 0, { tint: this.skin.dust, speed: { min: 40, max: 150 }, angle: { min: 195, max: 345 }, gravityY: 260, lifespan: { min: 260, max: 520 }, scale: { start: 0.32, end: 0 }, alpha: { start: 0.95, end: 0 }, emitting: false })
      .setDepth(DEPTH.puff);

    this.dust = this.stage.dots(DUST.count).setDepth(DEPTH.snow);
    for (let i = 0; i < DUST.count; i += 1) {
      const near = Math.random() ** 2;
      // The large ones float in front of the climb, the small ones far behind it.
      this.flakes.push({ x: Math.random() * SEEN.width, y: Math.random() * SEEN.height, z: lerp(-DUST.deep, DUST.close, near), size: 0.07 + near * 0.16 + near ** 3 * 0.3, alpha: (0.45 + Math.random() * 0.45) * (1 - 0.6 * near ** 3), speed: (55 + near * 130) * this.skin.wind.down, drift: (14 + near * 40) * this.skin.wind.side });
    }
    this.makeVignette();
    // Not in a cave: there the dark is the point.
    if (!this.map.crystals) {
      this.shafts = Array.from({ length: SHAFTS.count }, (_, i) => this.stage.image(0, 0, "shaft").setTint(this.skin.dust).setGlow().setZ(SHAFTS.z).setDepth(DEPTH.backdrop).setRotation(SHAFTS.slant).setScale(2.2 + (i % 2) * 1.6, 9));
    }
    this.vignette = this.stage.image(0, 0, "vignette").setDepth(DEPTH.vignette);

    this.keys = this.stage.keys;
    this.listeners.onReady();
    this.begin(this.startXOf(look));
  }

  private begin(x: number) {
    const { resume, board } = this.setup;
    this.climber = createClimber(x);
    this.clock = this.rope?.clock() ?? 0;
    this.startedAt = this.clock;
    if (this.map.lava) this.lava = lavaStart(this.clock);
    if (resume) {
      this.hearts = clamp(resume.hearts, 1, ROUND.hearts);
      if (resume.meters > 0) this.stand(landingLedge(this.map.path, resume.meters * PIXELS_PER_METER, 0));
    }
    this.listeners.onHearts(this.hearts, this.shield);
    this.placeCatapult(x, 0, 1);
    // Roped players would be torn apart by a launch that only one of them gets.
    this.nextQuickAt = this.rope ? Infinity : this.clock + ROUND.quickEvery;
    this.viewY = this.targetViewY();
    this.viewX = this.targetViewX();
    this.draw(0);
    if (this.rope && board) this.boardingSince = this.clock;
    if (resume?.round) this.openRound(resume.round, resume.again);
    else if (resume?.opening !== undefined) this.launch(resume.opening);
    else if (!resume && this.boardingSince === null) this.openRound("START");
  }

  /** The players on the same rope changed, or one of them lost or found the connection. */
  setMates(mates: readonly RopeMate[]) {
    for (const [id, mate] of this.mates) {
      if (mates.some((other) => other.id === id)) continue;
      mate.remove();
      this.mates.delete(id);
    }
    const ids = [this.rope?.me ?? "", ...mates.map(({ id }) => id)].sort();
    for (const { id, away } of mates) {
      const known = this.mates.get(id);
      if (known) known.away = away;
      else this.mates.set(id, new ClimbMate(this.stage, id, ids.indexOf(id) % LOOKS.length, this.skin.art.knight, DEPTH.mate, { x: this.startXOf(ids.indexOf(id)), h: 0, facing: 1, mode: "asked", ledge: 0, holds: true, opening: null, by: null }, away));
    }
  }

  /** Back after a lost connection: the mates may be far above by now. */
  board() {
    if (this.rope && !this.finished) this.boardingSince = this.clock;
  }

  activity(): ClimbActivity {
    if (this.anchor) return "hanging";
    return this.carrier || this.idle > IDLE_SECONDS ? "idle" : "climbing";
  }

  /** Pays for the answers of the open round. Returns the height the player ends up at, in meters, or null while that depends on the mate or the round is repeated. */
  finishRound(correct: number): number | null {
    const { climber, round } = this;
    if (!round) return climber.h / PIXELS_PER_METER;
    if (repeats(round, correct)) {
      this.openRound(round, true);
      return null;
    }
    // Mates went on during the repeats, further than the rope reaches: ride to them.
    if (this.again && [...this.mates.values()].some(({ state }) => state.holds && this.heights[state.ledge] - this.heights[this.lastLedge] > ROPE.length)) this.board();
    this.again = false;
    this.round = null;
    this.safe = ROUND.safeSeconds;
    this.coolLava();
    // The keys belong to the game again, not to a text field of the question.
    if (this.keys) this.keys.captured = true;
    if (!this.rope) this.nextQuickAt = this.clock + ROUND.quickEvery;
    if (round !== "START") this.nextFallAt = this.clock + ROUND.fallEvery;
    if (correct === ROUND.questions) this.shield = true;

    let to: number | null = null;
    if (round === "PULL") {
      if (correct > 0) this.rope?.send({ type: "pull", ledge: this.lastLedge });
    } else if (round === "START") {
      to = this.launch(correct);
      this.listeners.onHearts(this.hearts, this.shield);
      if (to === null) return null;
    } else if (round === "QUICK") {
      const target = launchMeters(round, correct, climber.h / PIXELS_PER_METER) * PIXELS_PER_METER;
      const ledge = landingLedge(this.map.path, target, 0);
      if (correct > 0 && this.level[ledge].h > climber.h) this.leap((to = ledge));
    } else if (round === "HEARTS") {
      this.hearts = correct;
    } else {
      this.shoot((to = this.refuge()));
    }
    this.listeners.onHearts(this.hearts, this.shield);
    return (to === null ? climber.h : this.level[to].h) / PIXELS_PER_METER;
  }

  /** Pays the opening questions out. Roped players wait for each other: null, the launch follows. */
  private launch(correct: number): number | null {
    if (this.rope) {
      this.opening = correct;
      this.waitingSince = this.clock;
      return null;
    }
    const to = landingLedge(this.map.path, launchMeters("START", correct, 0) * PIXELS_PER_METER, 1);
    this.shoot(to);
    return to;
  }

  /** Where a fall goes back to: the last ledge under the feet, or its neighbour when that one breaks or fades. */
  private refuge(): number {
    const { h, cracks, fades } = this.level[this.lastLedge];
    return cracks || fades !== undefined ? landingLedge(this.map.path, h, 0) : this.lastLedge;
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
    this.flight = { fromX: x, fromH: h, viaX: x, viaH, load: clamp((h - floor) / 1100, 0.45, 0.9), to, elapsed: 0 };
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

  private openRound(kind: RoundKind, again = false) {
    this.round = kind;
    this.again = again;
    this.climber.vx = 0;
    this.announceQuick(null);
    // Letters and spaces have to reach the text fields of the question.
    if (this.keys) this.keys.captured = false;
    this.listeners.onRound(kind, again);
  }

  private announceQuick(seconds: number | null) {
    if (seconds === this.quickIn) return;
    this.quickIn = seconds;
    this.listeners.onQuickIn(seconds);
  }

  /** One frame of climbing. The clock, and with it everything that moves, stands still during questions and launches. */
  private climb(dt: number) {
    const { climber, level } = this;
    const mates = [...this.mates.values()];
    const input = this.readInput();
    const before = climber.h;
    const events = stepClimber(climber, input, level, this.clock, dt, this.solid, this.map.wind ? windPush(this.hazardClock) : 0, flowAt(this.map, climber.x, climber.h));
    this.clock += dt;
    this.sink(dt);
    this.safe = Math.max(0, this.safe - dt);
    this.dizzy = Math.max(0, this.dizzy - dt);

    const ceiling = Math.min(...mates.map(({ state }) => ropeCeiling(state, this.heights)));
    if (climber.vh > 0 && climber.h > ceiling) {
      Object.assign(climber, { h: Math.max(before, ceiling), vh: 0 });
      this.tautFor = 0.7;
    }
    if (events.jumped) this.puffs.explode(events.doubled ? 16 : 6, climber.x, -climber.h);
    if (events.landed) {
      this.landPose = LAND_POSE_SECONDS;
      this.puffs.explode(10, climber.x, -climber.h);
    }
    if (events.bounced) this.puffs.explode(18, climber.x, -climber.h);
    if (events.tore) this.puffs.explode(8, climber.x, -climber.h);
    if (this.finished) return;

    const ledge = climber.standingOn;
    if (ledge !== null) {
      this.lastLedge = ledge;
      this.fallAsked = false;
      const { cracks, arrow } = level[ledge];
      if ((cracks && this.crack(ledge) === "whole") || (arrow && arrowAt(this.since(ledge)).state === "ready")) this.stepped.set(ledge, this.clock);
    }
    if (this.atTop()) {
      this.finished = true;
      this.announceQuick(null);
      this.listeners.onFinish(this.clock - this.startedAt);
      return;
    }

    this.pickHearts();
    if (this.map.crystals?.some((crystal) => touches(climber, crystal))) this.litAt = this.clock;
    this.bumpSnow(before);
    if (this.safe === 0) {
      const blow = this.snowOnHead() ?? this.arrowOnRow();
      if (blow !== null) this.hurt(blow);
    }
    if (this.safe === 0) {
      for (const hazard of this.map.hazards) {
        const blow = hazardHit(hazard, climber, this.hazardClock);
        if (!blow) continue;
        const effect = hazardEffect(hazard);
        if (effect === "dizzy") {
          this.dizzy = SPORE.dizzy;
          continue;
        }
        if (effect === "wash") {
          Object.assign(climber, { vx: (climber.x < hazard.x ? -1 : 1) * WASH.push, vh: Math.max(climber.vh, WASH.lift), standingOn: null });
          continue;
        }
        if (hazard.kind === "fence") climber.x = outOfFences(climber.x, hazard.h, [hazard]);
        this.hurt(blow.x);
        break;
      }
    }
    // Lava is a blow like any other, and throws back up to the last ledge.
    if (this.safe === 0 && climber.h < this.lavaTop()) {
      this.hurt(climber.x);
      this.leap(this.refuge());
      return;
    }
    if (this.round) return;
    this.idle = climber.standingOn === null || input.left || input.right || input.jump ? 0 : this.idle + dt;
    const holder = climber.standingOn === null && mates.find(({ state }) => ropeCatches(climber, this.lastLedge, state, this.heights));
    if (holder) {
      this.anchor = holder.id;
      return;
    }
    if (this.idle > ROPE.idleAfter && this.lastLedge !== this.summit) {
      this.carrier = this.helper()?.id ?? null;
      if (this.carrier) return;
    }
    if (climber.standingOn !== null && this.isDown("pull") && mates.some(({ state }) => state.mode === "hanging")) {
      this.openRound("PULL");
      return;
    }
    if (climber.standingOn === null && !this.fallAsked && !mates.some(({ state }) => state.holds) && level[this.lastLedge].h - climber.h > ROUND.deepFall * PIXELS_PER_METER) {
      // Questions after every slip were more questions than climbing: soon after a round the fall just goes on.
      if (this.clock >= this.nextFallAt) {
        this.openRound("FALL");
        return;
      }
      this.fallAsked = true;
    }

    const left = Math.ceil(this.nextQuickAt - this.clock);
    // Never interrupt a jump: the round waits for the feet to be on a ledge.
    if (left <= 0 && climber.standingOn !== null) this.openRound("QUICK");
    else this.announceQuick(left <= ROUND.quickWarning ? Math.max(1, left) : null);
  }

  /** Finished: on the summit, and in roped mode with every mate there or on somebody's back. */
  private atTop(): boolean {
    const up = ({ state }: ClimbMate) => state.ledge === this.summit && state.holds;
    const carrier = this.carrier ? this.mates.get(this.carrier) : undefined;
    return (carrier ? up(carrier) : this.climber.standingOn === this.summit) && [...this.mates.values()].every((mate) => up(mate) || mate.state.mode === "carried");
  }

  /** A mate who can carry somebody. */
  private helper(): ClimbMate | undefined {
    return [...this.mates.values()].find(({ state }) => state.mode === "free" || state.mode === "asked");
  }

  private readonly solid = (index: number) => {
    const { h, fades } = this.level[index];
    return this.crack(index) !== "gone" && this.heights[index] - h < SINK.depth && (fades === undefined || fadeState(fades, this.hazardClock) !== "gone");
  };

  private lavaTop() {
    return this.lava ? lavaLevel(this.lava, this.clock, this.level[this.summit].h) : -Infinity;
  }

  /** A round, a launch or a rescue is over: the lava must not be right there. */
  private coolLava() {
    if (this.lava) this.lava = lavaBack(this.lava, this.clock, this.level[this.summit].h, this.climber.h);
  }

  /** Seconds, on the obstacles' clock, since somebody stepped on a cracked ledge or a plate. */
  private since(index: number) {
    const at = this.stepped.get(index);
    return at === undefined ? undefined : (this.clock - at) * this.tempo;
  }

  private crack(index: number) {
    return crackState(this.level[index].cracks ? this.since(index) : undefined, this.map.crack);
  }

  /** The ledges of the swamp go down under the feet and come back up without them. */
  private sink(dt: number) {
    this.level.forEach((ledge, index) => {
      if (ledge.sinks) ledge.h = this.heights[index] - sinkStep(this.heights[index] - ledge.h, this.climber.standingOn === index, dt);
    });
  }

  /** Where the arrow of a pressure plate hits the player, or null. */
  private arrowOnRow(): number | null {
    for (const [index, ledge] of this.level.entries()) {
      const hit = ledge.arrow ? arrowHit(ledge, ledge.arrow, this.climber, this.since(index)) : null;
      if (hit) return hit.x;
    }
    return null;
  }

  private snowSince(index: number) {
    const bump = this.bumped.get(index);
    return bump && this.clock - bump.at;
  }

  /** A head that goes up through a snowy ledge shakes the nearest load loose. */
  private bumpSnow(before: number) {
    const { climber } = this;
    for (const { index, spots } of this.snowViews) {
      if (snowLoad(this.snowSince(index)).state !== "hang" || !headBumps(this.level[index], climber.x, before, climber.h)) continue;
      const spot = spots.reduce((best, x, i) => (Math.abs(x - climber.x) < Math.abs(spots[best] - climber.x) ? i : best), 0);
      this.bumped.set(index, { at: this.clock, spot });
    }
  }

  /** Where a falling snow load lands on the player, or null. The load is spent: it goes on as "gone". */
  private snowOnHead(): number | null {
    for (const { index, spots } of this.snowViews) {
      const bump = this.bumped.get(index);
      if (!bump || !snowHits(this.climber, spots[bump.spot], this.level[index].h, this.clock - bump.at)) continue;
      bump.at = this.clock - SNOW.shake - Math.sqrt((2 * SNOW.drop) / SNOW.gravity);
      return spots[bump.spot];
    }
    return null;
  }

  private pickHearts() {
    const { climber } = this;
    this.map.hearts.forEach((heart, index) => {
      const { x, h } = heart;
      if (this.taken.has(index) || !touches(climber, heart)) {
        this.touching.delete(index);
        return;
      }
      if (this.hearts >= ROUND.hearts) {
        // Said once per touch, not on every frame inside the heart.
        if (!this.touching.has(index)) this.listeners.onHeartTouch?.(false);
        this.touching.add(index);
        return;
      }
      this.taken.add(index);
      this.hearts += 1;
      this.puffs.explode(14, x, -h);
      const view = this.heartViews[index];
      const pop = this.prop("heart", x, h).setScale(view.scale).setY(view.y).setDepth(DEPTH.front);
      this.pops.push({ view: pop, scale: view.scale, y: view.y, age: 0 });
      this.listeners.onHearts(this.hearts, this.shield);
      this.listeners.onHeartTouch?.(true);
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
    if (!this.still) this.stage.shake(0.14, 0.014 * SEEN.width);
    this.listeners.onHearts(this.hearts, this.shield);
    if (this.hearts === 0) this.openRound("HEARTS");
  }

  /** What a mate's screen has to say. */
  receive(from: string, message: RopeMessage) {
    if (message.type === "state") {
      this.mates.get(from)?.hear(message.state);
    } else if (this.anchor) {
      this.anchor = null;
      this.leap(message.ledge);
    }
  }

  /** Off the rope or off a mate's back, onto a ledge. */
  private stand(ledge: number) {
    const { climber } = this;
    const platform = this.level[ledge];
    const x = platformX(platform, this.clock);
    const reach = platform.half * 0.7;
    Object.assign(climber, { x: outOfFences(clamp(climber.x, x - reach, x + reach), platform.h, this.map.hazards), h: platform.h, vx: 0, vh: 0, standingOn: ledge, buffered: 0, jumpHeld: true });
    Object.assign(this, { anchor: null, carrier: null, idle: 0, lastLedge: ledge, safe: ROUND.safeSeconds, landPose: LAND_POSE_SECONDS });
    this.stepped.delete(ledge);
    this.coolLava();
  }

  /** At the end of the rope: holding jump climbs up to the mate's ledge. */
  private hang(dt: number) {
    const { climber } = this;
    const state = this.mates.get(this.anchor!)?.state;
    climber.vx = 0;
    if (!state?.holds) {
      this.anchor = null;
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
    const carrier = this.mates.get(this.carrier!);
    // The one below stood still too, or is gone: somebody has to do the carrying.
    const mate = carrier && carrier.state.mode !== "carried" ? carrier : this.helper();
    if (!mate) {
      this.stand(this.lastLedge);
      return;
    }
    this.carrier = mate.id;
    if (mate.state.holds) this.lastLedge = mate.state.ledge;
    Object.assign(climber, { x: mate.x - 18, h: mate.h + 30, vx: 0, vh: 0, facing: mate.state.facing, standingOn: null });
    const input = this.readInput();
    if (this.atTop()) {
      this.finished = true;
      this.listeners.onFinish(this.clock - this.startedAt);
    } else if (mate.state.holds && (input.left || input.right || input.jump)) this.stand(mate.state.ledge);
  }

  /** The clock of a roped pair never stops, so a moving ledge keeps carrying a player who is answering. A conveyor does not: it would drop them. */
  private waitOnLedge(dt: number) {
    const ledge = this.climber.standingOn;
    if (ledge !== null && this.level[ledge].move) stepClimber(this.climber, { left: false, right: false, jump: false }, this.level, this.clock, dt, this.solid);
  }

  /** Onto the back of a mate who is already on the way up; with nobody there, this player starts or goes on alone. */
  private lookForRide() {
    if (this.boardingSince === null || this.round || this.flight || this.anchor) return;
    const ahead = [...this.mates.values()].find(({ state }) => state.ledge > 0 && state.holds && state.mode !== "carried");
    if (ahead) {
      Object.assign(this, { boardingSince: null, waitingSince: null, carrier: ahead.id });
      return;
    }
    const nobodyLeft = [...this.mates.values()].every((mate) => mate.away || (mate.heard && mate.state.ledge === 0));
    if (!nobodyLeft && this.clock - this.boardingSince < ROPE.boardWithin) return;
    this.boardingSince = null;
    if (!this.setup.resume && this.lastLedge === 0 && this.opening === null) this.openRound("START");
  }

  private launchTogether() {
    if (this.waitingSince === null || this.opening === null) return;
    const mates = [...this.mates.values()].filter(({ state }) => state.mode !== "carried");
    // Late: the others are climbing already.
    if (mates.some(({ state }) => state.ledge > 0) && this.boardingSince === null) this.boardingSince = this.clock;
    const known = mates.flatMap(({ state }) => (state.opening === null ? [] : [state.opening]));
    if (this.boardingSince !== null || (known.length < mates.length && this.clock - this.waitingSince < ROPE.waitForMates)) return;
    this.waitingSince = null;
    const average = Math.round(known.reduce((sum, correct) => sum + correct, this.opening) / (known.length + 1));
    this.shoot(landingLedge(this.map.path, launchMeters("START", average, 0) * PIXELS_PER_METER, 1));
  }

  private followRope(rope: RopeLink, dt: number) {
    const { climber } = this;
    this.clock = rope.clock();
    this.tautFor = Math.max(0, this.tautFor - dt);
    this.launchTogether();
    this.lookForRide();

    const mode = this.carrier || this.again ? "carried" : this.anchor ? "hanging" : this.round || this.waiting() ? "asked" : "free";
    const holds = (mode === "free" || mode === "asked") && climber.h > this.heights[this.lastLedge] - 20;
    const key = `${mode} ${this.lastLedge} ${holds} ${this.opening} ${this.carrier}`;
    this.sent.ago += dt;
    if (key !== this.sent.key || this.sent.ago >= ROPE.sendEvery) {
      this.sent = { key, ago: 0 };
      rope.send({ type: "state", state: { x: climber.x, h: climber.h, facing: climber.facing, mode, ledge: this.lastLedge, holds, opening: this.opening, by: this.carrier } });
    }

    const notice = this.ropeNotice();
    if (notice !== this.notice) {
      this.notice = notice;
      this.listeners.onRope?.(notice);
    }
  }

  /** On the ground until the others are ready, or until a mate to ride on is found. */
  private waiting() {
    return this.waitingSince !== null || this.boardingSince !== null;
  }

  private ropeNotice(): RopeNotice | null {
    if (this.finished || this.round || this.flight) return null;
    if (this.waitingSince !== null) return "waitStart";
    if (this.carrier) return "carried";
    if (this.anchor) return "hanging";
    const states: MateState[] = [...this.mates.values()].map(({ state }) => state);
    if (states.some(({ mode }) => mode === "hanging")) return "pull";
    if (this.climber.standingOn === this.summit) return "waitTop";
    if (this.tautFor > 0) return "taut";
    return states.some(({ mode, by }) => mode === "carried" && by === this.rope?.me) ? "carrying" : null;
  }

  private fly(flight: Flight, dt: number) {
    const { climber } = this;
    const target = this.level[flight.to];
    const targetX = outOfFences(platformX(target, this.clock), target.h, this.map.hazards);
    const before = climber.h;
    const wasLoading = flight.elapsed < flight.load;
    flight.elapsed += dt;
    climber.standingOn = null;
    if (flight.elapsed < flight.load) {
      const t = flight.elapsed / flight.load;
      climber.x = flight.fromX;
      climber.h = lerp(flight.fromH, flight.viaH, t * t);
      climber.vh = dt > 0 ? (climber.h - before) / dt : 0;
      return;
    }
    if (wasLoading) this.puffs.explode(30, flight.viaX, -flight.viaH);
    if (flight.load > 0) this.catapult.firedFor += dt;
    const t = Math.min(1, (flight.elapsed - flight.load) / FLIGHT.seconds);
    climber.x = lerp(flight.viaX, targetX, t);
    climber.h = lerp(flight.viaH, target.h, t) + 4 * FLIGHT.arc * t * (1 - t);
    climber.vh = dt > 0 ? (climber.h - before) / dt : 0;
    climber.facing = targetX >= flight.viaX ? 1 : -1;
    this.puffs.explode(1, climber.x, -climber.h - 40);
    if (t < 1) return;
    // jumpHeld: a jump key still down from before the questions must not fire on touchdown.
    Object.assign(climber, { x: targetX, h: target.h, vx: 0, vh: 0, standingOn: flight.to, coyote: 0, buffered: 0, jumpHeld: true });
    this.flight = null;
    // Whatever stands or passes on the landing ledge leaves time to step away.
    this.safe = ROUND.safeSeconds;
    this.lastLedge = flight.to;
    this.stepped.delete(flight.to);
    this.coolLava();
    this.landPose = LAND_POSE_SECONDS;
    this.puffs.explode(16, climber.x, -climber.h);
  }

  update(_time: number, deltaMs: number) {
    // A long stall (tab hidden, slow phone) must not become one giant step through a ledge.
    const dt = Math.min(deltaMs / 1000, 1 / 20);
    if (this.flight) this.fly(this.flight, dt);
    else if (this.anchor) this.hang(dt);
    else if (this.carrier) this.ride();
    else if (!this.round && !this.waiting()) this.climb(dt);
    else if (this.rope) this.waitOnLedge(dt);
    if (this.rope) this.followRope(this.rope, dt);

    const height = Math.floor(Math.min(this.climber.h, this.level[this.summit].h) / PIXELS_PER_METER);
    // Going up counts from the landing on: the top of a jump or of a launch is not a height reached.
    const landed = this.climber.standingOn !== null && !this.flight;
    const meters = landed || this.lastMeters < 0 ? height : Math.min(height, this.lastMeters);
    if (meters !== this.lastMeters) {
      this.lastMeters = meters;
      this.listeners.onHeight(meters);
    }
    this.draw(dt);
  }

  private readInput(): ClimbInput {
    if (this.finished) return { left: false, right: false, jump: false };
    const input = { left: this.isDown("left"), right: this.isDown("right"), jump: this.isDown("jump") };
    return this.dizzy > 0 ? mirrored(input) : input;
  }

  private isDown(action: Action): boolean {
    return this.touch[action] || Boolean(this.keys?.isDown(action));
  }

  private targetViewX() {
    // The picture covers the window, so a window narrower than 16:9 shows less than SEEN.width: follow by what is visible.
    const half = this.stage.visible.width / 2;
    return clamp(this.climber.x, half, CLIMB.worldWidth - half);
  }

  private targetViewY() {
    return Math.min(GROUND_MARGIN - SEEN.height / 2, -this.climber.h - 70);
  }

  private draw(dt: number) {
    const { climber } = this;
    this.viewY += (this.targetViewY() - this.viewY) * (1 - Math.exp(-dt * 7));
    this.viewX += (this.targetViewX() - this.viewX) * (1 - Math.exp(-dt * 5));
    this.stage.centerOn(this.viewX, this.viewY);
    const ease = dt === 0 ? 1 : 1 - Math.exp(-dt * LEAN.ease);
    this.lean.x += ((this.still ? 0 : clamp(climber.vx / CLIMB.runSpeed, -1, 1) * LEAN.side) - this.lean.x) * ease;
    this.lean.y += ((this.still ? 0 : clamp(climber.vh / CLIMB.jumpSpeed, -1, 1) * LEAN.up) - this.lean.y) * ease;
    this.stage.lean(this.lean.x, this.lean.y);
    this.view.x = this.viewX;
    this.view.y = this.viewY;
    this.view.width = this.stage.visible.width;
    this.view.height = this.stage.visible.height;
    this.vignette.setPosition(this.viewX, this.viewY).setDisplaySize(SEEN.width * 1.2, SEEN.height * 1.2);
    this.shafts.forEach((shaft, i) => {
      // They stay on screen, sway slowly and breathe.
      const across = (i + 0.5) / SHAFTS.count - 0.5;
      shaft.setPosition(this.viewX + across * SEEN.width * 1.1 + Math.sin(this.clock * 0.25 + i * 1.7) * 60, this.viewY - 40).setAlpha(SHAFTS.alpha * (0.7 + 0.3 * Math.sin(this.clock * 0.6 + i * 2.1)));
    });

    const progress = Math.min(1, climber.h / this.level[this.summit].h);
    const slack = (this.backdrop.displayHeight - SEEN.height) / 2;
    const backdropTarget = slack * (2 * progress - 1);
    this.backdropOffset = dt === 0 ? backdropTarget : lerp(this.backdropOffset, backdropTarget, 1 - Math.exp(-dt * 3));
    const backdropOffset = this.backdropOffset;
    this.backdrop.setPosition(CLIMB.worldWidth / 2 - (climber.x - CLIMB.worldWidth / 2) * 0.04, this.viewY + backdropOffset);

    for (const { platform, parts } of this.movers) {
      const x = platformX(platform, this.clock);
      for (const part of parts) part.object.x = x + part.offset;
    }

    this.landPose = Math.max(0, this.landPose - dt);
    const { x, h, vx, vh, facing } = climber;
    poseKnight(this.player, this.skin.art.knight, this.clock, { x, h, vx, vh, facing, standing: climber.standingOn !== null, landing: this.landPose > 0 });
    this.player.setRotation(this.anchor ? Math.sin(this.clock * 2.4) * 0.09 : 0);
    for (const mate of this.mates.values()) mate.draw(dt, this.clock, climber, this.mates.get(mate.state.by ?? "") ?? climber, this.anchor !== null || this.tautFor > 0);

    this.drawProps();

    const floor = this.floorUnder(climber.x, climber.h);
    const gap = Math.min(1, (climber.h - floor) / 320);
    this.shadow.setPosition(climber.x, -floor + 5).setScale((1.5 - gap * 0.7) * BODY_SCALE, (0.32 - gap * 0.14) * BODY_SCALE).setAlpha(0.5 - gap * 0.38);

    const top = this.viewY - SEEN.height / 2;
    const wind = this.map.wind ? windAt(this.hazardClock) : null;
    const gust = wind?.state === "gust" ? wind.side : 0;
    const left = this.viewX - SEEN.width / 2;
    this.dust.begin();
    for (const flake of this.flakes) {
      const { z, size, alpha, speed, drift } = flake;
      flake.x = wrap(flake.x + (drift + gust * GUST.speed * (0.5 + size * 4)) * dt, left - 20, left + SEEN.width + 20);
      flake.y = wrap(flake.y + speed * dt, top - 20, top + SEEN.height + 20);
      this.dust.put(flake.x, flake.y, z, DOT * size * (gust ? GUST.stretch : (this.skin.streak?.x ?? 1)), DOT * size * (this.skin.streak?.y ?? 1), this.skin.dust, alpha, this.viewX, this.viewY);
    }
    this.dust.end();
    this.pops = this.pops.filter((pop) => {
      pop.age += dt;
      const t = Math.min(1, pop.age / HEART_POP);
      const out = 1 - (1 - t) ** 3;
      pop.view.setScale(pop.scale * (1 + 1.4 * out)).setAlpha(1 - out).setY(pop.y - 70 * out);
      if (t === 1) pop.view.destroy();
      return t < 1;
    });
    // Blinks while the gust is coming, stays while it blows.
    this.gustArrow
      ?.setVisible(wind !== null && wind.state !== "calm" && (wind.state === "gust" || Math.floor(this.clock * 6) % 2 === 0))
      .setFlipX(wind?.side === -1)
      .setPosition(this.viewX, top + 150);
  }

  /** Height of the highest whole ledge under the point. */
  private floorUnder(x: number, h: number): number {
    return this.level.reduce((best, p, index) => (p.h <= h + 1 && p.h > best && Math.abs(x - platformX(p, this.clock)) <= p.half && this.solid(index) ? p.h : best), 0);
  }

  private drawProps() {
    const { climber, catapult } = this;
    this.hazardViews.forEach((place) => place());
    this.heartViews.forEach((view, index) => {
      view.setVisible(!this.taken.has(index)).setY(-this.map.hearts[index].h + Math.sin(this.clock * 3 + index) * 6);
      this.heartGlows[index].setVisible(view.visible).setY(view.y).setScale(2.2 + 0.4 * Math.sin(this.clock * 4 + index)).setAlpha(0.22);
    });
    this.level.forEach((ledge, index) => {
      const view = this.ledgeViews[index];
      if (ledge.sinks) view.setY(-ledge.h);
      if (ledge.fades !== undefined) {
        const fade = fadeState(ledge.fades, this.hazardClock);
        view.setAlpha(fade === "gone" ? 0.16 : fade === "flicker" && Math.floor(this.clock * 16) % 2 ? 0.45 : 1);
      }
      if (!ledge.cracks) return;
      const state = this.crack(index);
      if (state === "gone" && view.visible) this.puffs.explode(22, ledge.x, -ledge.h);
      view.setVisible(state !== "gone").setX(ledge.x + (state === "shaking" ? Math.sin(this.clock * 70) * 3 : 0));
    });
    for (const { index, spots, views } of this.snowViews) {
      const load = snowLoad(this.snowSince(index));
      const loose = this.bumped.get(index)?.spot;
      views.forEach((view, spot) => {
        const mine = spot === loose;
        view.setVisible(!mine || load.state !== "gone").setPosition(spots[spot] + (mine && load.state === "shake" ? Math.sin(this.clock * 70) * 3 : 0), -this.level[index].h + (mine ? load.fall : 0));
      });
    }
    const swing = Math.min(1, catapult.firedFor / CATAPULT.swing);
    catapult.arm.setRotation(catapult.direction * lerp(-CATAPULT.loaded, CATAPULT.fired, swing));
    this.bubble.setVisible(this.shield).setPosition(climber.x, -climber.h - 62 * BODY_SCALE);
    this.daze.forEach((dot, index) => {
      const turn = this.clock * 7 + (index * Math.PI * 2) / 3;
      dot.setVisible(this.dizzy > 0).setPosition(climber.x + Math.cos(turn) * 26, -climber.h - 128 * BODY_SCALE + Math.sin(turn) * 7);
    });
    this.dazeLabel.setVisible(this.dizzy > 0).setPosition(climber.x, -climber.h - 128 * BODY_SCALE - 14);
    this.player.setAlpha(this.safe > 0 && !this.flight && Math.floor(this.clock * 14) % 2 ? 0.45 : 1);
    if (this.lavaView) {
      const { deep, top, sparks, under } = this.lavaView;
      const [x, y] = [CLIMB.worldWidth / 2 + Math.sin(this.clock * 0.6) * LAVA_VIEW.drift, -this.lavaTop()];
      top.setPosition(x, y);
      deep.setPosition(x, y + under);
      sparks.setPosition(x, y);
    }
    if (this.darkView) {
      const { hole, sides } = this.darkView;
      const radius = lightRadius(this.litAt === undefined ? undefined : this.clock - this.litAt);
      const [x, y] = [climber.x, -climber.h - 60];
      hole.setPosition(x, y).setDisplaySize(2 * radius, 2 * radius);
      // One pixel under the picture's rim, which is as black: no light leaks between them.
      sides[0].setPosition(x - radius + 1, y);
      sides[1].setPosition(x + radius - 1, y);
      sides[2].setPosition(x, y - radius + 1);
      sides[3].setPosition(x, y + radius - 1);
    }
  }

  /** `flip`: mirrored around the point that stands on the spot. */
  private prop(key: string, x: number, h: number, flip = false) {
    const { w, h: height, ox, oy } = this.skin.art[key];
    return this.stage.image(x, -h, key).setOrigin(flip ? 1 - ox / w : ox / w, oy / height).setFlipX(flip).setScale(ART_SCALE).setDepth(DEPTH.prop);
  }

  private addHazard(hazard: Hazard) {
    const { x, h } = hazard;
    if (hazard.kind === "log") {
      const rope = this.stage.tileSprite(x, -h, this.stage.picture("rope").w, hazard.length / ART_SCALE, "rope").setOrigin(0.5, 0).setScale(ART_SCALE).setDepth(DEPTH.rope);
      const wood = this.prop("log", x, h);
      this.hazardViews.push(() => {
        const spot = logAt(hazard, this.hazardClock);
        rope.setRotation(-spot.angle);
        wood.setPosition(spot.x, -spot.h).setRotation(-spot.angle);
      });
      return;
    }
    if (hazard.kind === "icicle") {
      const ice = this.prop("icicle", x, h).setDepth(DEPTH.front);
      this.hazardViews.push(() => {
        const now = icicleAt(hazard, this.hazardClock);
        ice.setVisible(now.state !== "gone").setPosition(x + (now.state === "shake" ? Math.sin(this.clock * 70) * 3 : 0), -now.h);
      });
      return;
    }
    if (hazard.kind === "ghost") {
      const ghost = this.prop("ghost", x, h).setDepth(DEPTH.front);
      this.hazardViews.push(() => {
        const spot = sawAt(hazard, this.hazardClock);
        const shown = ghostShown(hazard, this.hazardClock);
        if (spot.x !== ghost.x) ghost.setFlipX(spot.x < ghost.x);
        // Half there, it is harmless: clearly paler than whole.
        ghost.setPosition(spot.x, -spot.h).setAlpha(shown === 1 ? 1 : shown * 0.5);
      });
      return;
    }
    if (hazard.kind === "spider") {
      const thread = this.stage.tileSprite(x, -h, this.stage.picture("rope").w, ROPE_LENGTH / ART_SCALE, "rope").setOrigin(0.5, 1).setScale(ART_SCALE).setDepth(DEPTH.rope).fadeTop();
      const body = this.prop("spider", x, h).setDepth(DEPTH.front);
      this.hazardViews.push(() => {
        const now = spiderAt(hazard, this.hazardClock);
        const at = x + (now.state === "warn" ? Math.sin(this.clock * 70) * 3 : 0);
        thread.setPosition(at, -now.h);
        body.setPosition(at, -now.h);
      });
      return;
    }
    if (hazard.kind === "mud") {
      const bubble = this.prop("mud", x, h);
      const splash = this.stage
        .particles(x, -h - MUD.lift, { tint: this.skin.dust, speed: { min: 120, max: 320 }, lifespan: { min: 200, max: 340 }, scale: { start: 0.9, end: 0.2 }, alpha: { start: 0.95, end: 0 }, frequency: 8, emitting: false })
        .setDepth(DEPTH.front);
      this.hazardViews.push(() => {
        const now = mudAt(hazard, this.hazardClock);
        splash.emitting = now.state === "pop";
        bubble.setVisible(now.state !== "pop").setScale(ART_SCALE * (0.4 + 0.6 * now.size));
      });
      return;
    }
    if (hazard.kind === "boulder") {
      const rock = this.prop("boulder", x, h);
      this.hazardViews.push(() => {
        const spot = sawAt(hazard, this.hazardClock);
        rock.setPosition(spot.x, -spot.h).setRotation((spot.x - x) / 38);
      });
      return;
    }
    if (hazard.kind === "saw") {
      const { spins, rail } = this.skin.saw ?? { spins: true, rail: true };
      if (rail) this.stage.line(x, -h, hazard.to.x, -hazard.to.h, 3, 0x2b3350).setDepth(DEPTH.rope);
      const blade = this.prop("saw", x, h);
      this.hazardViews.push(() => {
        const spot = sawAt(hazard, this.hazardClock);
        // What does not spin looks where it goes.
        if (spins) blade.setRotation(this.clock * 11);
        else if (spot.x !== blade.x) blade.setFlipX(spot.x < blade.x);
        blade.setPosition(spot.x, -spot.h);
      });
      return;
    }
    if (hazard.kind === "spore") {
      const cap = this.prop("spore", x, h);
      const cloud = this.stage
        .particles(x, -h - SPORE.lift, { tint: [0xc9ff5a, 0xd58bff, 0xffffff], x: { min: -70, max: 70 }, y: { min: -70, max: 70 }, speed: { min: 10, max: 60 }, lifespan: { min: 380, max: 620 }, scale: { start: 0.7, end: 1.5 }, alpha: { start: 0.5, end: 0 }, frequency: 22, emitting: false })
        .setDepth(DEPTH.front);
      this.hazardViews.push(() => {
        const state = sporeState(hazard, this.hazardClock);
        cloud.emitting = state === "puff";
        cap.setScale(ART_SCALE * (state === "warn" ? 1 + 0.12 * Math.abs(Math.sin(this.clock * 16)) : 1));
      });
      return;
    }
    if (hazard.kind === "bolt") {
      const mark = this.stage.image(x, -h, "dot").setTint(0xfff3a0).setDepth(DEPTH.front);
      const line = this.stage.image(x, -h, "ray").setOrigin(0.5, 1).setDepth(DEPTH.front);
      const flash = this.prop("bolt", x, h).setDepth(DEPTH.front);
      this.hazardViews.push(() => {
        const state = boltState(hazard, this.hazardClock);
        const pulse = 0.6 + 0.4 * Math.abs(Math.sin(this.clock * 18));
        mark.setVisible(state !== "rest").setScale(state === "strike" ? 1.7 : pulse, 0.36);
        line.setVisible(state === "warn").setAlpha(0.55 * pulse).setDisplaySize(9, BOLT.length);
        flash.setVisible(state === "strike").setFlipX(Math.floor(this.clock * 20) % 2 === 0);
      });
      return;
    }
    if (hazard.kind === "beam" || hazard.kind === "geyser" || hazard.kind === "rod") {
      const jet = JETS[hazard.kind];
      const wide = { beam: 46, geyser: 64, rod: 70 }[hazard.kind];
      this.prop("beam", x, h);
      const beam = this.stage.image(x, -h - jet.foot, "ray").setOrigin(0.5, 1).setDepth(DEPTH.front);
      const { spray } = this.skin.beam;
      const drops = spray
        ? this.stage
            .particles(x, -h - jet.foot, { tint: spray, glow: true, x: { min: -10, max: 10 }, speedY: { min: -560, max: -380 }, speedX: { min: -26, max: 26 }, lifespan: { min: 300, max: 520 }, scale: { start: 0.75, end: 0.1 }, alpha: { start: 0.85, end: 0 }, frequency: 12, emitting: false })
            .setDepth(DEPTH.front)
        : null;
      this.hazardViews.push(() => {
        const state = beamState(hazard, this.hazardClock);
        const pulse = 0.85 + 0.15 * Math.sin(this.clock * 40);
        if (drops) drops.emitting = state === "on";
        beam.setVisible(state !== "off").setAlpha(state === "on" ? 1 : 0.5 * pulse).setDisplaySize(state === "on" ? wide * pulse : 10, jet.length - jet.foot);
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
      const ball = this.prop("ball", x, h).setScale(ART_SCALE * 1.25).setDepth(DEPTH.front);
      // The ring is as wide as what hurts.
      const ring = this.stage.image(x, -h, "ring").setDisplaySize(2 * BALL_RADIUS, 2 * BALL_RADIUS).setDepth(DEPTH.front);
      const trail = Array.from({ length: BALL_TRAIL.pieces }, (_, i) => this.stage.image(x, -h, "dot").setTint(0xff7a1a).setDisplaySize(38 - 7 * i, 38 - 7 * i).setAlpha(0.9 - 0.2 * i).setDepth(DEPTH.prop));
      const arrow = this.stage.image(x, -h, "mark").setDepth(DEPTH.glow);
      const mark = { x: 0, y: 0, angle: 0 };
      this.hazardViews.push(() => {
        const now = throwerAt(hazard, this.hazardClock);
        armed.setVisible(now.armed);
        calm.setVisible(!now.armed);
        ball.setVisible(now.ball !== null);
        ring.setVisible(now.ball !== null);
        // Seconds since the throw.
        const flown = now.ball ? (now.ball.x - x) / (hazard.facing * THROWER.speed) : 0;
        if (now.ball) {
          ball.setPosition(now.ball.x, -now.ball.h).setRotation(this.clock * 6);
          ring.setPosition(now.ball.x, -now.ball.h);
        }
        for (let i = 0; i < trail.length; i += 1) {
          const back = BALL_TRAIL.gap * (i + 1);
          const shown = now.ball !== null && flown >= back;
          trail[i].setVisible(shown);
          if (shown) trail[i].setPosition(now.ball!.x - hazard.facing * THROWER.speed * back, -(now.ball!.h - (THROWER.lift - THROWER.gravity * flown) * back - (THROWER.gravity * back * back) / 2));
        }
        // From the moment the thrower takes aim until the ball is on screen.
        const warns = (now.armed || now.ball !== null) && edgeMark(this.view, now.ball ? now.ball.x : x, now.ball ? -now.ball.h : -h - THROWER.handHeight, mark) && ballComes(this.view, hazard, flown);
        arrow.setVisible(warns);
        if (warns) arrow.setPosition(mark.x, mark.y).setRotation(mark.angle).setScale(1 + 0.15 * Math.sin(this.clock * 12));
      });
      return;
    }
    this.prop("fence", x, h);
  }

  private addPlatform(platform: LevelPlatform) {
    const { w, h, ox, oy } = this.skin.art[platform.art];
    const body = this.stage.image(platform.x, -platform.h, platform.art).setOrigin(ox / w, oy / h).setScale(platform.art === "ground" ? ART_SCALE * WIDEN : ART_SCALE, ART_SCALE).setDepth(DEPTH.ledge);
    const parts: { object: { x: number }; offset: number }[] = [{ object: body, offset: 0 }];
    if (platform.art === "bridge") {
      const ropeWidth = this.stage.picture("rope").w;
      for (const offset of [-BRIDGE_POST, BRIDGE_POST]) {
        const rope = this.stage.tileSprite(platform.x + offset, -platform.h - 30, ropeWidth, ROPE_LENGTH / ART_SCALE, "rope").setOrigin(0.5, 1).setScale(ART_SCALE).setDepth(DEPTH.rope).fadeTop();
        parts.push({ object: rope, offset });
      }
    }
    if (platform.belt) {
      const { h: height, oy } = this.skin.art.belt;
      const speed = Math.abs(platform.belt);
      const band = this.stage.tileSprite(platform.x, -platform.h, (2 * platform.half) / ART_SCALE, height, "belt").setOrigin(0.5, oy / height).setScale(ART_SCALE).setFlipX(platform.belt < 0).setDepth(DEPTH.ledge);
      this.hazardViews.push(() => {
        band.tilePositionX = (-speed * this.clock) / ART_SCALE;
      });
      if ("cog" in this.skin.art) {
        const { belt } = platform;
        const cog = this.prop("cog", platform.x, platform.h - COG.drop).setDepth(DEPTH.ledge);
        this.hazardViews.push(() => cog.setRotation((belt * this.clock) / COG.radius));
      }
    }
    if (platform.arrow) {
      const side = platform.arrow;
      const index = this.ledgeViews.length;
      const from = arrowFrom(platform.x, side);
      this.prop("slot", from, platform.h, side < 0);
      const glow = this.stage.image(from, -platform.h - (ARROW.low + ARROW.high) / 2, "dot").setTint(0xff5a3c).setDepth(DEPTH.front);
      const arrow = this.prop("arrow", from, platform.h, side < 0).setDepth(DEPTH.front);
      this.hazardViews.push(() => {
        const { state, along } = arrowAt(this.since(index));
        glow.setVisible(state === "warn").setScale(0.5 + 0.4 * Math.abs(Math.sin(this.clock * 18)));
        arrow.setVisible(state === "fly").setX(from + side * along);
      });
    }
    if (platform.snowy) {
      const spots = snowSpots(platform);
      this.snowViews.push({ index: this.ledgeViews.length, spots, views: spots.map((x) => this.prop("snow-load", x, platform.h)) });
    }
    this.ledgeViews.push(body);
    if (platform.move) this.movers.push({ platform, parts });
  }

  /** The lava: its picture across the whole world, more of its colour under that, and sparks that rise from it. */
  private addLava() {
    const { w, h, ox, oy } = this.skin.art.lava;
    const deep = this.stage.rectangle(0, 0, w * ART_SCALE * WIDEN, SEEN.height, LAVA_VIEW.deep).setOrigin(0.5, 0).setDepth(DEPTH.front);
    const top = this.stage.image(0, 0, "lava").setOrigin(ox / w, oy / h).setScale(ART_SCALE * WIDEN, ART_SCALE).setDepth(DEPTH.front);
    const sparks = this.stage.particles(0, 0, { tint: this.skin.beam.spray, glow: true, x: { min: -CLIMB.worldWidth / 2, max: CLIMB.worldWidth / 2 }, speedY: { min: -150, max: -50 }, speedX: { min: -24, max: 24 }, lifespan: { min: 700, max: 1500 }, scale: { start: 0.42, end: 0 }, alpha: { start: 0.9, end: 0 }, frequency: 45 }).setDepth(DEPTH.front);
    this.lavaView = { deep, top, sparks, under: top.displayHeight * (1 - oy / h) - 2 };
  }

  /** The dark of a cave: one picture with a soft hole over the climber and four black sides around it, which is cheap on an old phone. What hurts glows through it, and so do the crystals. */
  private addDark(crystals: readonly { x: number; h: number }[]) {
    const half = DARK.size / 2;
    this.stage.paint("dark", DARK.size, DARK.size, (context) => {
      const gradient = context.createRadialGradient(half, half, half * DARK.lit, half, half, half);
      gradient.addColorStop(0, "rgba(0,0,0,0)");
      gradient.addColorStop(1, "rgba(0,0,0,1)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, DARK.size, DARK.size);
    });
    const side = (originX: number, originY: number) => this.stage.rectangle(0, 0, DARK.around, DARK.around, 0x000000).setOrigin(originX, originY).setDepth(DEPTH.dark);
    this.darkView = { hole: this.stage.image(0, 0, "dark").setDepth(DEPTH.dark), sides: [side(1, 0.5), side(0, 0.5), side(0.5, 1), side(0.5, 0)] };

    for (const { x, h } of crystals) this.prop("crystal", x, h).setDepth(DEPTH.glow);
    for (const hazard of this.map.hazards) {
      const glow = (dx: number, tint: number) => this.stage.image(hazard.x + dx, -hazard.h - 30, "dot").setTint(tint).setDepth(DEPTH.glow);
      if (hazard.kind === "saw") {
        // A bat is two red eyes in the dark.
        const eyes = [-DARK.eyes, DARK.eyes].map((dx) => glow(dx, 0xff5a3c).setScale(0.17));
        this.hazardViews.push(() => {
          const spot = sawAt(hazard, this.hazardClock);
          eyes.forEach((eye, index) => eye.setPosition(spot.x + (index ? DARK.eyes : -DARK.eyes), -spot.h - 4));
        });
      } else if (hazard.kind === "icicle") {
        const tip = glow(0, 0x9be4ff).setScale(0.3).setAlpha(0.6);
        this.hazardViews.push(() => {
          const now = icicleAt(hazard, this.hazardClock);
          tip.setVisible(now.state !== "gone").setY(-now.h + ICICLE.length);
        });
      } else glow(0, 0x9be4ff).setScale(1.3, 0.4).setAlpha(0.5);
    }
  }

  /** Water that runs down (`speed` below zero) or up through a column, as fast as `speed` pixels per second. */
  private addColumn(key: string, column: Column, speed: number) {
    const { w } = this.skin.art[key];
    for (let top = column.top; top > column.h; top -= COLUMN_PIECE) {
      const piece = this.stage.tileSprite(column.x, -top, w, Math.min(COLUMN_PIECE, top - column.h) / ART_SCALE, key).setOrigin(0.5, 0).setScale(ART_SCALE).setAlpha(0.8).setDepth(DEPTH.front);
      this.hazardViews.push(() => {
        piece.tilePositionY = (speed * this.clock) / ART_SCALE;
      });
    }
  }

  /** Hot core, coloured glow, fading out at the top. */
  private makeBeam() {
    this.stage.paint("ray", 64, 256, (context) => {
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
    });
  }

  /** The ring around a thrown ball and the arrow that warns of one: both dark-rimmed, to show on snow and in the dark. */
  private makeBallMarks() {
    const size = MARK_SIZE;
    const middle = size / 2;
    const draw = (key: string, paint: (context: CanvasRenderingContext2D) => void) => this.stage.paint(key, size, size, paint);
    const circle = (context: CanvasRenderingContext2D, radius: number, width: number, color: string, x = middle) => {
      context.beginPath();
      context.arc(x, middle, radius, 0, Math.PI * 2);
      context.lineWidth = width;
      context.strokeStyle = color;
      context.stroke();
    };
    draw("ring", (context) => {
      circle(context, middle - 7, 14, "black");
      circle(context, middle - 9, 7, "gold");
    });
    // A pin that points to the right (rotation 0) with a ball in it: not to be taken for a play button.
    draw("mark", (context) => {
      context.beginPath();
      context.arc(middle - 10, middle, 32, Math.PI * 0.22, Math.PI * 1.78);
      context.lineTo(size - 3, middle);
      context.closePath();
      context.lineWidth = 10;
      context.strokeStyle = "black";
      context.stroke();
      context.fillStyle = "crimson";
      context.fill();
      circle(context, 8, 16, "white", middle - 10);
    });
  }

  /** Darkens the corners in the colour of the map's shadows, so the eye stays on the climb. */
  private makeVignette() {
    const size = 256;
    const { shadow } = this.skin;
    const tone = `${(shadow >> 16) & 255},${(shadow >> 8) & 255},${shadow & 255}`;
    this.stage.paint("vignette", size, size, (context) => {
      const gradient = context.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size * 0.62);
      gradient.addColorStop(0, `rgba(${tone},0)`);
      gradient.addColorStop(1, `rgba(${tone},0.6)`);
      context.fillStyle = gradient;
      context.fillRect(0, 0, size, size);
    });
    // A shaft of light: bright in the middle, soft to the sides and to both ends.
    this.stage.paint("shaft", 64, 128, (context) => {
      const across = context.createLinearGradient(0, 0, 64, 0);
      across.addColorStop(0, "rgba(255,255,255,0)");
      across.addColorStop(0.5, "rgba(255,255,255,1)");
      across.addColorStop(1, "rgba(255,255,255,0)");
      context.fillStyle = across;
      context.fillRect(0, 0, 64, 128);
      const along = context.createLinearGradient(0, 0, 0, 128);
      along.addColorStop(0, "rgba(0,0,0,0.25)");
      along.addColorStop(0.35, "rgba(0,0,0,1)");
      along.addColorStop(1, "rgba(0,0,0,0)");
      context.globalCompositeOperation = "destination-in";
      context.fillStyle = along;
      context.fillRect(0, 0, 64, 128);
    });
  }
}
