// A strip that flies after the climber: scarf, tail or feather. Every link turns towards where it wants to point,
// the far ones later than the near ones, so the strip always lies in one soft curve.
import type * as Phaser from "phaser";

type Vec = { x: number; y: number };

export type StreamerOptions = {
  /** In game pixels. */
  length: number;
  /** How strongly the air pushes it back, per 1000 pixels a second. */
  air: number;
  /** How far the wind swings the end, in radians. */
  wave: number;
  phase?: number;
  /** The picture has its root at the bottom. */
  fromTip?: boolean;
};

/** The pictures have two pixels for one game pixel. */
const SCALE = 0.5;
const NODES = 18;
/** How fast the first and the last link follow. */
const FOLLOW = { root: 26, end: 5.5 } as const;
/** Faster than this the climber was put somewhere else. */
const FASTEST = 1500;

/** Turns the links for `seconds`: `rest` is where a link wants to point, `speed` how the climber moves. */
export function bend(links: Vec[], rest: (t: number) => Vec, speed: Vec, air: number, seconds: number) {
  for (const [i, link] of links.entries()) {
    const t = i / (links.length - 1);
    const goal = rest(t);
    const push = (air * (0.25 + 0.75 * t)) / 1000;
    const follow = 1 - Math.exp(-(FOLLOW.root + (FOLLOW.end - FOLLOW.root) * Math.sqrt(t)) * seconds);
    link.x += (goal.x - speed.x * push - link.x) * follow;
    link.y += (goal.y - speed.y * push - link.y) * follow;
  }
}

export class Streamer {
  private readonly rope: Phaser.GameObjects.Rope;
  private readonly options: StreamerOptions;
  private readonly links: Vec[];
  private readonly drawn: Vec[];
  private readonly speed: Vec = { x: 0, y: 0 };
  private last: Vec | null = null;
  private clock = 0;

  constructor(scene: Phaser.Scene, texture: string, depth: number, options: StreamerOptions) {
    this.options = options;
    this.links = Array.from({ length: NODES }, () => ({ x: 0, y: 0 }));
    this.drawn = Array.from({ length: NODES }, () => ({ x: 0, y: 0 }));
    this.rope = scene.add.rope(0, 0, texture, undefined, this.drawn, false).setScale(SCALE).setDepth(depth);
  }

  /** `rest` gives the direction of a link at rest, from 0 at the root to 1 at the end. */
  update(anchor: Vec, seconds: number, rest: (t: number) => Vec) {
    const { links, drawn, speed, options } = this;
    const { length, air, wave, phase = 0, fromTip } = options;
    this.clock += seconds;
    if (!this.last) bend(links, rest, speed, 0, Infinity);
    else if (seconds > 0) {
      const now = { x: (anchor.x - this.last.x) / seconds, y: (anchor.y - this.last.y) / seconds };
      const follow = 1 - Math.exp(-14 * seconds);
      if (Math.hypot(now.x, now.y) < FASTEST) {
        speed.x += (now.x - speed.x) * follow;
        speed.y += (now.y - speed.y) * follow;
      }
      bend(links, rest, speed, air, seconds);
    }
    this.last = { ...anchor };

    const step = length / (NODES - 1);
    const at = { ...anchor };
    for (const [i, link] of links.entries()) {
      const t = i / (NODES - 1);
      if (i > 0) {
        const angle = Math.atan2(link.y, link.x) + wave * t * (Math.sin(this.clock * 3.4 - t * 5 + phase) + 0.4 * Math.sin(this.clock * 5.9 - t * 8 + phase * 2));
        at.x += Math.cos(angle) * step;
        at.y += Math.sin(angle) * step;
      }
      const point = drawn[fromTip ? NODES - 1 - i : i];
      point.x = at.x / SCALE;
      point.y = at.y / SCALE;
    }
    this.rope.setDirty();
  }
}
