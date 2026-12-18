// Draws Sun Wukong from his parts: a trunk, a head with nine turns, arms and legs that bend along their bones, and what flies after him.
import type * as Phaser from "phaser";

import art from "@/features/games/swing/assets/wukong.json";
import type { Surface } from "@/features/games/swing/engine/swing-map";
import { Streamer } from "@/features/games/swing/engine/streamer";
import { BODY, isHolding, type Climber, type Hand } from "@/features/games/swing/engine/swing-physics";

/** The pictures have two pixels for one game pixel. */
const SCALE = 0.5;
const SEGMENTS = 26;
/** The palm lies this far past the wrist, the sole this far past the ankle. */
const PALM = 12;
const SOLE = 12;
/** Elbows, knees and wrists are rounded over this many game pixels to each side. */
const ROUND = 30;
/** A limb is never folded tighter than this share of its length: closer than that it points into the picture and looks shorter. */
const FOLD = 0.72;
/** The player has to look this far to the other side before the head turns round. */
const TURN_AT = 24;
/** From the hip to where a foot looks for the wall, and how far it may be left behind before it steps. */
const FOOT = { x: 24, down: 62, step: 30, reach: 80 } as const;
/** Arms and legs lie behind the back: a little darker, so the body stands out. */
const LIMB_SHADE = 0xeee4e0;
const GRIPS = ["open", "half", "grip"] as const;
const FRAMES = art.head.frames;

export const WUKONG_PARTS: readonly string[] = [
  "trunk",
  "leg-l",
  "leg-r",
  "scarf",
  "tail",
  "feather",
  ...GRIPS.flatMap((grip) => [`arm-l-${grip}`, `arm-r-${grip}`]),
  ...Array.from({ length: FRAMES }, (_, index) => `head-${index}`),
];

type Vec = { x: number; y: number };
/** Where the joints are in a strip picture, from its top edge. */
type Strip = { h: number; root: number; mid: number; end: number };
type Limb = { rope: Phaser.GameObjects.Rope; strip: Strip; points: Vec[]; bend: number };
type Foot = Vec & { planted: Vec | null };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const mix = (a: Vec, b: Vec, t: number): Vec => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const unit = (v: Vec): Vec => {
  const length = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / length, y: v.y / length };
};
const ease = (from: number, to: number, rate: number, seconds: number) => to + (from - to) * Math.exp(-rate * seconds);

/** Follows a value and swings a little past it, like anything with weight. */
class Spring {
  value = 0;
  private speed = 0;
  private readonly stiffness: number;
  private readonly damping: number;

  constructor(stiffness: number, damping: number) {
    this.stiffness = stiffness;
    this.damping = damping;
  }

  follow(target: number, seconds: number): number {
    const steps = Math.ceil(seconds * 120);
    const step = seconds / Math.max(1, steps);
    for (let i = 0; i < steps; i += 1) {
      this.speed += ((target - this.value) * this.stiffness - this.speed * this.damping) * step;
      this.value += this.speed * step;
    }
    return this.value;
  }
}

/** Elbow or knee between two ends; `bend` from -1 to 1 says to which side it sticks out. */
function joint(a: Vec, b: Vec, first: number, second: number, bend: number): Vec {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const way = unit({ x: b.x - a.x, y: b.y - a.y });
  const short = Math.min(1, Math.max(0.3, length / ((first + second) * FOLD)));
  const upper = first * short;
  const lower = second * short;
  const reach = Math.max(1, Math.min(length, upper + lower));
  const along = length > reach ? (length * first) / (first + second) : (upper ** 2 - lower ** 2 + reach ** 2) / (2 * reach);
  const off = Math.sqrt(Math.max(0, upper ** 2 - along ** 2)) * bend;
  return { x: a.x + way.x * along - way.y * off, y: a.y + way.y * along + way.x * off };
}

export class WukongView {
  private readonly trunk: Phaser.GameObjects.Image;
  /** Two neighbouring turns of the head; the upper one fades in while the head turns. */
  private readonly heads: readonly [Phaser.GameObjects.Image, Phaser.GameObjects.Image];
  private readonly arms: { left: Limb; right: Limb };
  private readonly legs: { left: Limb; right: Limb };
  private readonly scarf: readonly Streamer[];
  private readonly tail: Streamer;
  private readonly feathers: readonly Streamer[];
  private readonly grips = { left: 0, right: 0 };
  private readonly feet: { left: Foot; right: Foot } = { left: { x: 0, y: 0, planted: null }, right: { x: 0, y: 0, planted: null } };
  private readonly tilt = new Spring(130, 15);
  private readonly nod = new Spring(90, 11);
  private readonly swing = new Spring(60, 7);
  private readonly stretch = new Spring(220, 15);
  private turn = (FRAMES - 1) / 2;
  private side = 1;
  private tuck = 0;
  private clock = 0;
  private placed = false;
  private core: Vec = { x: 0, y: 0 };

  private readonly surfaceAt: (x: number, h: number) => Surface;

  constructor(scene: Phaser.Scene, depth: number, surfaceAt: (x: number, h: number) => Surface) {
    this.surfaceAt = surfaceAt;
    const limb = (texture: string, strip: Strip, at: number): Limb => {
      const points = Array.from({ length: SEGMENTS }, () => ({ x: 0, y: 0 }));
      return { rope: scene.add.rope(0, 0, texture, undefined, points, false).setColors(LIMB_SHADE).setScale(SCALE).setDepth(at), strip, points, bend: 0 };
    };
    // Seen from behind: the wall, the limbs that reach for it, the back, the head.
    this.legs = { left: limb("leg-l", art.legs, depth), right: limb("leg-r", art.legs, depth) };
    this.arms = { left: limb("arm-l-open", art.arms, depth + 0.1), right: limb("arm-r-open", art.arms, depth + 0.1) };
    this.trunk = scene.add.image(0, 0, "trunk").setOrigin(art.trunk.ox / art.trunk.w, art.trunk.oy / art.trunk.h).setDepth(depth + 0.2);
    const head = (at: number) => scene.add.image(0, 0, "head-0").setScale(SCALE).setOrigin(art.head.ox / art.head.w, art.head.oy / art.head.h).setDepth(at);
    this.heads = [head(depth + 0.3), head(depth + 0.31)];
    this.tail = new Streamer(scene, "tail", depth + 0.22, { length: art.lengths.tail * 0.9, air: 1.4, wave: 0.28 });
    this.scarf = [-1, 1].map((side) => new Streamer(scene, "scarf", depth + 0.24, { length: art.lengths.scarf * (side < 0 ? 0.86 : 0.7), air: 2.6, wave: 0.34, phase: side * 1.3 }));
    this.feathers = [-1, 1].map((side) => new Streamer(scene, "feather", depth + 0.28, { length: art.lengths.feather * 0.8, air: 1.1, wave: 0.1, phase: side, fromTip: true }));
  }

  /** Bends a strip from `root` to `end`; the hand or foot goes on from there in the direction `tip`. What lies before the root stays inside the body. */
  private draw(limb: Limb, root: Vec, end: Vec, tip: Vec, bend: number, seconds: number) {
    const { strip, points, rope } = limb;
    limb.bend = ease(limb.bend, bend, 12, seconds);
    const mid = joint(root, end, Math.abs(strip.mid - strip.root), Math.abs(strip.end - strip.mid), limb.bend);
    const start = unit({ x: this.core.x - root.x, y: this.core.y - root.y });
    const down = Math.sign(strip.end - strip.root);
    const onBones = (position: number): Vec => {
      const past = (position - strip.end) * down;
      if (past >= 0) return { x: end.x + tip.x * past, y: end.y + tip.y * past };
      const before = (strip.root - position) * down;
      if (before >= 0) return { x: root.x + start.x * before, y: root.y + start.y * before };
      const second = (position - strip.mid) * down > 0;
      return second ? mix(mid, end, (position - strip.mid) / (strip.end - strip.mid)) : mix(mid, root, (position - strip.mid) / (strip.root - strip.mid));
    };
    for (const [index, point] of points.entries()) {
      const position = (strip.h * index) / (SEGMENTS - 1);
      let x = 0;
      let y = 0;
      for (let k = -3; k <= 3; k += 1) {
        const at = onBones(position + (k / 3) * ROUND);
        x += at.x / 7;
        y += at.y / 7;
      }
      point.x = x / SCALE;
      point.y = y / SCALE;
    }
    rope.setDirty();
  }

  /** `aim` is where the player looks, null while nobody does. Call once per frame. */
  update(climber: Climber, aim: { x: number; h: number } | null, seconds: number) {
    this.clock += seconds;
    const holding = isHolding(climber);
    const held = [climber.left, climber.right].filter((hand) => hand.holds);
    const pull = held.length === 1 ? Math.atan2(climber.x - held[0].x + (held[0] === climber.left ? -1 : 1) * art.shoulder, Math.max(60, held[0].h - climber.h + 60)) : 0;
    const tilt = this.tilt.follow(holding ? clamp(-pull * 0.55, -0.6, 0.6) : clamp(climber.vx * 0.0012, -0.7, 0.7), seconds);
    // Longer in a fall or a jump, shorter when the arms catch the weight, and always breathing.
    const stretch = 1 + clamp(this.stretch.follow(holding ? 0 : Math.min(0.07, Math.abs(climber.vh) * 0.0001), seconds), -0.06, 0.09) + Math.sin(this.clock * 2.1) * 0.008;

    const middle = { x: climber.x, y: -(climber.h + BODY.shoulder.h) };
    const cos = Math.cos(tilt);
    const sin = Math.sin(tilt);
    const onBody = (x: number, y: number): Vec => ({ x: middle.x + (x / stretch) * cos - y * stretch * sin, y: middle.y + (x / stretch) * sin + y * stretch * cos });
    this.trunk.setPosition(middle.x, middle.y).setRotation(tilt).setScale(SCALE / stretch, SCALE * stretch);

    this.core = onBody(0, art.hip.y * 0.5);
    const lean = this.head(onBody(0, art.neck), climber, aim, tilt, seconds);
    this.fly(onBody, onBody(0, art.neck), tilt, lean, seconds);
    this.arm("left", climber.left, onBody(-art.shoulder, 0), -1, seconds);
    this.arm("right", climber.right, onBody(art.shoulder, 0), 1, seconds);

    const swing = this.swing.follow(clamp(-climber.vx * 0.0016, -0.9, 0.9), seconds);
    this.tuck = ease(this.tuck, holding ? 0 : climber.vh > 0 ? 1 : 0.35, 8, seconds);
    for (const side of [-1, 1] as const) this.leg(side, onBody(side * art.hip.x, art.hip.y), holding, tilt - swing, seconds);
    this.placed = true;
  }

  private head(neck: Vec, climber: Climber, aim: { x: number; h: number } | null, tilt: number, seconds: number): number {
    const dx = aim ? aim.x - climber.x : 0;
    const dy = aim ? aim.h - climber.h - 50 : 0;
    if (Math.abs(dx) > TURN_AT) this.side = Math.sign(dx);
    // Never straight at the wall: the player should see a face. Alone it looks around a little.
    const far = aim ? Math.abs(dx) > 70 : Math.sin(this.clock * 0.7) > -0.2;
    const want = (FRAMES - 1) / 2 + this.side * (far ? 4 : 3);
    const away = want - this.turn;
    const step = seconds * (6 + Math.abs(away) * 7);
    this.turn = Math.abs(away) <= step ? want : this.turn + Math.sign(away) * step;

    const up = clamp(Math.atan2(dy, Math.max(90, Math.abs(dx))), -0.5, 0.6);
    const nod = this.nod.follow(-up * this.side * 0.4 + clamp(climber.vx * 0.0003, -0.15, 0.15), seconds);
    const lean = tilt * 0.5 + nod;
    const frame = Math.min(FRAMES - 2, Math.floor(this.turn));
    for (const [index, head] of this.heads.entries()) {
      head.setTexture(`head-${frame + index}`).setPosition(neck.x, neck.y).setRotation(lean);
    }
    const part = this.turn - frame;
    // The lower picture stays whole until the upper one covers it, so the rock never shines through.
    this.heads[0].setAlpha(Math.min(1, (1 - part) * 2));
    this.heads[1].setAlpha(Math.min(1, part * 2));
    return lean;
  }

  /** Scarf, tail and feathers: each starts on the body and comes after it. */
  private fly(onBody: (x: number, y: number) => Vec, neck: Vec, tilt: number, lean: number, seconds: number) {
    // Blown a little to the side he turns his back to.
    for (const [index, scarf] of this.scarf.entries()) scarf.update(onBody(index ? 4 : -4, art.knot), seconds, (t) => ({ x: -this.side * (index ? 0.15 : 0.55) * (0.5 + t), y: 1 - 0.3 * t }));
    const turning = (v: Vec, angle: number): Vec => ({ x: v.x * Math.cos(angle) - v.y * Math.sin(angle), y: v.x * Math.sin(angle) + v.y * Math.cos(angle) });
    // The tail comes out from under the belt, swings out and curls up at its end.
    this.tail.update(onBody(0, art.tail), seconds, (t) => {
      const angle = 1.15 - 3 * t * t;
      return turning({ x: -this.side * Math.cos(angle), y: Math.sin(angle) }, tilt);
    });
    const turned = (this.turn - (FRAMES - 1) / 2) / ((FRAMES - 1) / 2);
    const open = 1 - Math.abs(turned);
    for (const [index, feather] of this.feathers.entries()) {
      const side = index ? 1 : -1;
      const root = turning({ x: side * (3 + 10 * open) + turned * 12, y: -44 }, lean);
      // Up from the crown, then over to the back of the head.
      feather.update({ x: neck.x + root.x, y: neck.y + root.y }, seconds, (t) => turning({ x: side * (0.16 + 0.75 * open * t) - turned * 1.5 * t, y: -1 + 0.75 * t }, lean));
    }
  }

  private arm(name: "left" | "right", hand: Hand, shoulder: Vec, side: number, seconds: number) {
    const limb = this.arms[name];
    this.grips[name] = clamp(this.grips[name] + (hand.holds ? 1 : -1) * seconds * 22, 0, GRIPS.length - 1);
    limb.rope.setTexture(`arm-${name === "left" ? "l" : "r"}-${GRIPS[Math.round(this.grips[name])]}`);
    const palm = { x: hand.x, y: -hand.h };
    const way = unit({ x: palm.x - shoulder.x, y: palm.y - shoulder.y });
    // A hand that holds hangs from its fingers: it points up more than the arm does.
    const tip = unit({ x: way.x, y: way.y - (this.grips[name] / 2) * 0.7 - 0.15 });
    const wrist = { x: palm.x - tip.x * PALM, y: palm.y - tip.y * PALM };
    // The elbow points outwards and down, also when the hand is behind the head.
    this.draw(limb, shoulder, wrist, tip, clamp((way.x - way.y * side * 0.7) * 1.8, -1, 1), seconds);
  }

  /** While the hands hold, a foot stands on the rock and steps after the body; without rock it dangles. */
  private leg(side: -1 | 1, hip: Vec, holding: boolean, hang: number, seconds: number) {
    const name = side < 0 ? "left" : "right";
    const foot = this.feet[name];
    const wall = { x: hip.x + side * FOOT.x, y: hip.y + FOOT.down };
    const left = foot.planted && (Math.hypot(foot.planted.x - wall.x, foot.planted.y - wall.y) > FOOT.step || Math.hypot(foot.planted.x - hip.x, foot.planted.y - hip.y) > FOOT.reach);
    if (!holding || left) foot.planted = null;
    if (holding && !foot.planted && this.surfaceAt(wall.x, -wall.y)) foot.planted = wall;

    const kick = holding ? Math.sin(this.clock * 1.7 + side) * 0.05 : Math.sin(this.clock * 12) * side * 0.22;
    const angle = hang + kick - side * 0.3;
    const length = 78 - this.tuck * 18;
    const loose = { x: hip.x - Math.sin(angle) * length, y: hip.y + Math.cos(angle) * length };
    const target = foot.planted ?? loose;
    const rate = this.placed ? (foot.planted ? 16 : 22) : Infinity;
    // Kept relative to the hip, so a fast fall does not leave the feet behind.
    const now = this.placed ? { x: foot.x + hip.x, y: foot.y + hip.y } : target;
    const follow = rate === Infinity ? 1 : 1 - Math.exp(-rate * seconds);
    const at = mix(now, target, follow);
    foot.x = at.x - hip.x;
    foot.y = at.y - hip.y;

    const tip = unit({ x: at.x - hip.x + side * 22, y: Math.max(20, at.y - hip.y) });
    this.draw(this.legs[name], hip, { x: at.x - tip.x * SOLE, y: at.y - tip.y * SOLE }, tip, -side, seconds);
  }
}
