// A roped mate on this screen: glides to where the mate last said to be, with the rope in between.
import type * as Phaser from "phaser";

import { addKnight, poseKnight } from "@/features/games/climb/engine/climb-knight";
import type { MateState } from "@/features/games/climb/engine/climb-rope";
import type { ArtBox } from "@/features/games/climb/engine/climb-skins";

/** Where the rope is tied, above the feet. */
const WAIST = 42;
const ROPE_STEPS = 22;

type Place = { x: number; h: number };

export class ClimbMate {
  readonly id: string;
  away: boolean;
  /** The mate's screen has spoken at least once on this stage. */
  heard = false;
  /** Where the mate is drawn. */
  x: number;
  h: number;
  private told: MateState;
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly rope: Phaser.GameObjects.Graphics;
  private readonly art: ArtBox;

  constructor(scene: Phaser.Scene, id: string, look: number, art: ArtBox, depth: number, start: MateState, away: boolean) {
    this.id = id;
    this.away = away;
    this.art = art;
    this.told = start;
    this.x = start.x;
    this.h = start.h;
    this.rope = scene.add.graphics().setDepth(depth);
    this.sprite = addKnight(scene, look, depth);
  }

  /** Somebody who lost the connection is carried along. */
  get state(): MateState {
    return this.away ? { ...this.told, mode: "carried", holds: false, by: null } : this.told;
  }

  hear(state: MateState) {
    this.told = state;
    this.heard = true;
  }

  remove() {
    this.sprite.destroy();
    this.rope.destroy();
  }

  /** `carrier` is where the one who carries this mate is drawn. */
  draw(dt: number, clock: number, own: Place, carrier: Place, taut: boolean) {
    const { state } = this;
    const before = { x: this.x, h: this.h };
    // A carried mate rides on a back, wherever the last message put them.
    const target = state.mode === "carried" ? { x: carrier.x - 18, h: carrier.h + 30 } : state;
    const glide = 1 - Math.exp(-dt * (state.mode === "carried" ? 30 : 9));
    this.x += (target.x - this.x) * glide;
    this.h += (target.h - this.h) * glide;
    const speed = (now: number, then: number) => (dt > 0 ? (now - then) / dt : 0);
    const vh = speed(this.h, before.h);
    const standing = state.mode !== "hanging" && state.mode !== "carried" && Math.abs(vh) < 60;
    poseKnight(this.sprite, this.art, clock, { x: this.x, h: this.h, vx: speed(this.x, before.x), vh, facing: state.facing, standing, landing: false });
    this.sprite.setRotation(state.mode === "hanging" ? Math.sin(clock * 2.4) * 0.09 : 0);
    this.drawRope(own, taut || state.mode === "hanging");
  }

  private drawRope(own: Place, taut: boolean) {
    const { rope } = this;
    rope.clear();
    if (this.state.mode === "carried") return;
    const from = { x: own.x, y: -own.h - WAIST };
    const to = { x: this.x, y: -this.h - WAIST };
    const sag = taut ? 0 : Math.max(30, 190 - Math.hypot(to.x - from.x, to.y - from.y) * 0.2);
    for (const [width, color] of [[9, 0x4a2d14], [5, taut ? 0xffb067 : 0xd9a45b]] as const) {
      rope.lineStyle(width, color, 1).beginPath().moveTo(from.x, from.y);
      for (let i = 1; i <= ROPE_STEPS; i += 1) {
        const t = i / ROPE_STEPS;
        rope.lineTo(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t + 4 * sag * t * (1 - t));
      }
      rope.strokePath();
    }
  }
}
