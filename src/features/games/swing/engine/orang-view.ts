// Draws the orangutan from its parts: a trunk with three head turns, and arms and legs that bend like cloth along their bones.
import type * as Phaser from "phaser";

import art from "@/features/games/swing/assets/orang.json";
import { BODY, isHolding, type Climber, type Hand } from "@/features/games/swing/engine/swing-physics";

/** The pictures have two pixels for one game pixel. */
const SCALE = 0.5;
const SEGMENTS = 18;
/** The palm lies this far past the wrist. */
const PALM = 14;
/** Share of an elbow's or knee's neighbourhood that is rounded, in game pixels. */
const ROUND = 26;
const TURN_AT = 70;

type Vec = { x: number; y: number };
/** Where the joints are in a strip picture, from its top edge. */
type Strip = { h: number; root: number; mid: number; end: number };
type Limb = { rope: Phaser.GameObjects.Rope; strip: Strip; points: Vec[]; bend: number };

const mix = (a: Vec, b: Vec, t: number): Vec => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const ease = (from: number, to: number, rate: number, seconds: number) => to + (from - to) * Math.exp(-rate * seconds);

/** Elbow or knee between two ends; `bend` from -1 to 1 says to which side it sticks out. */
function joint(a: Vec, b: Vec, first: number, second: number, bend: number): Vec {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const reach = Math.min(length, first + second);
  const along = (first ** 2 - second ** 2 + reach ** 2) / (2 * reach);
  const off = Math.sqrt(Math.max(0, first ** 2 - along ** 2)) * bend;
  const t = length > reach ? (first / (first + second)) * length : along;
  return { x: a.x + (dx / length) * t - (dy / length) * off, y: a.y + (dy / length) * t + (dx / length) * off };
}

/** The point of the bent limb that belongs to a point of the straight picture. */
function along(position: number, strip: Strip, root: Vec, mid: Vec, end: Vec): Vec {
  const { root: r, mid: m, end: e } = strip;
  const onBone = (p: number): Vec => ((p - m) * (r - m) > 0 ? mix(mid, root, (p - m) / (r - m)) : mix(mid, end, (p - m) / (e - m)));
  const distance = Math.abs(position - m);
  if (distance >= ROUND) return onBone(position);
  // Round the corner: the middle of two points that straddle it.
  const spread = ROUND - distance;
  return mix(onBone(position - spread), onBone(position + spread), 0.5);
}

export class OrangView {
  private readonly trunk: Phaser.GameObjects.Image;
  private readonly arms: { left: Limb; right: Limb };
  private readonly legs: { left: Limb; right: Limb };
  private tilt = 0;
  private legSwing = 0;
  private legSpeed = 0;
  private tuck = 0;
  private turn: "l" | "c" | "r" = "c";
  private clock = 0;

  constructor(scene: Phaser.Scene, depth: number) {
    const limb = (texture: string, strip: Strip, at: number): Limb => {
      const points = Array.from({ length: SEGMENTS }, () => ({ x: 0, y: 0 }));
      const rope = scene.add.rope(0, 0, texture, undefined, points, false).setScale(SCALE).setDepth(at);
      return { rope, strip, points, bend: 0 };
    };
    this.legs = { left: limb("leg-l", art.legs, depth), right: limb("leg-r", art.legs, depth) };
    this.trunk = scene.add.image(0, 0, "trunk-c").setScale(SCALE).setOrigin(art.trunk.ox / art.trunk.w, art.trunk.oy / art.trunk.h).setDepth(depth + 0.1);
    this.arms = { left: limb("arm-l-open", art["arms-open"], depth + 0.2), right: limb("arm-r-open", art["arms-open"], depth + 0.2) };
  }

  private draw(limb: Limb, root: Vec, end: Vec, bend: number, seconds: number) {
    const { strip, points, rope } = limb;
    limb.bend = ease(limb.bend, bend, 14, seconds);
    const mid = joint(root, end, Math.abs(strip.mid - strip.root), Math.abs(strip.end - strip.mid), limb.bend);
    for (const [index, point] of points.entries()) {
      const at = along((strip.h * index) / (SEGMENTS - 1), strip, root, mid, end);
      point.x = at.x / SCALE;
      point.y = at.y / SCALE;
    }
    rope.setDirty();
  }

  /** `aimX` is where the player looks. Call once per frame. */
  update(climber: Climber, aimX: number, seconds: number) {
    this.clock += seconds;
    const holding = isHolding(climber);
    const middle = { x: climber.x, y: -(climber.h + BODY.shoulder.h) };

    const held = [climber.left, climber.right].filter((hand) => hand.holds);
    const pull = held.length === 1 ? Math.atan2(climber.x - held[0].x + (held[0] === climber.left ? -1 : 1) * art.shoulder, Math.max(60, held[0].h - climber.h + 60)) : 0;
    this.tilt = ease(this.tilt, holding ? -pull * 0.55 : Math.max(-0.7, Math.min(0.7, climber.vx * 0.0012)), 9, seconds);

    const cos = Math.cos(this.tilt);
    const sin = Math.sin(this.tilt);
    const onBody = (x: number, y: number): Vec => ({ x: middle.x + x * cos - y * sin, y: middle.y + x * sin + y * cos });

    const look = aimX - climber.x;
    if (Math.abs(look) < TURN_AT * 0.6) this.turn = "c";
    else if (Math.abs(look) > TURN_AT) this.turn = look < 0 ? "l" : "r";
    this.trunk.setTexture(`trunk-${this.turn}`).setPosition(middle.x, middle.y).setRotation(this.tilt);

    this.arm("left", climber.left, onBody(-art.shoulder, 0), -1, seconds);
    this.arm("right", climber.right, onBody(art.shoulder, 0), 1, seconds);

    // Legs hang from the hips and come after the body, like a pendulum.
    const pushed = Math.max(-0.9, Math.min(0.9, -climber.vx * 0.0016));
    this.legSpeed += ((pushed - this.legSwing) * 60 - this.legSpeed * 7) * seconds;
    this.legSwing += this.legSpeed * seconds;
    this.tuck = ease(this.tuck, holding ? 0 : climber.vh > 0 ? 1 : 0.35, 8, seconds);
    const kick = holding ? Math.sin(this.clock * 1.7) * 0.03 : Math.sin(this.clock * 13) * 0.3;
    for (const side of [-1, 1] as const) {
      const angle = this.tilt - this.legSwing + side * (kick - 0.32);
      const length = 76 - this.tuck * 20;
      const hip = onBody(side * art.hip.x, art.hip.y);
      this.draw(side < 0 ? this.legs.left : this.legs.right, hip, { x: hip.x - Math.sin(angle) * length, y: hip.y + Math.cos(angle) * length }, -side, seconds);
    }
  }

  private arm(name: "left" | "right", hand: Hand, shoulder: Vec, side: number, seconds: number) {
    const limb = this.arms[name];
    limb.strip = art[hand.holds ? "arms-grip" : "arms-open"];
    limb.rope.setTexture(`arm-${name === "left" ? "l" : "r"}-${hand.holds ? "grip" : "open"}`);
    const palm = { x: hand.x, y: -hand.h };
    const dx = palm.x - shoulder.x;
    const dy = palm.y - shoulder.y;
    const length = Math.hypot(dx, dy) || 1;
    const wrist = { x: palm.x - (dx / length) * PALM, y: palm.y - (dy / length) * PALM };
    // The elbow points outwards and down.
    const outward = (-dy * side * 0.9 + dx * 0.45) / length;
    this.draw(limb, shoulder, wrist, Math.max(-1, Math.min(1, outward * 3)), seconds);
  }
}
