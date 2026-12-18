import * as Phaser from "phaser";

import fieldUrl from "@/features/games/hack/assets/network-field.webp?url";
import { hk } from "@/features/games/hack/hack-tokens";

const FIELD = { width: 1600, height: 900 } as const;

/** Where the machines stand in the render, in % of the picture (printed by scripts/game-art/firewall/scene.py). */
const SPOTS = {
  me: { x: 42.5, y: 51.2 },
  // The three machines a right answer lets the player break into, left to right.
  nodes: [{ x: 21.5, y: 39.2 }, { x: 77.1, y: 30.5 }, { x: 72.2, y: 49.7 }],
  victim: { x: 24.9, y: 23.8 },
} as const;

const FONT = "'Be Vietnam Pro', sans-serif";
const tone = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;
const at = (spot: { x: number; y: number }) => ({ x: (spot.x / 100) * FIELD.width, y: (spot.y / 100) * FIELD.height + 40 });

export type StageTone = "gain" | "none" | "hack";
export type StageEvents = { onPick: (slot: number) => void };

type Node = { ring: Phaser.GameObjects.Arc; label: Phaser.GameObjects.Text; pulse: Phaser.Tweens.Tween };

/** The network the player attacks: three machines to break into, the data coming home, the hack on a classmate. */
class HackScene extends Phaser.Scene {
  private nodes: Node[] = [];
  private beam: Phaser.GameObjects.Graphics | null = null;
  private banner: Phaser.GameObjects.Text | null = null;
  private victim: { ring: Phaser.GameObjects.Arc; name: Phaser.GameObjects.Text } | null = null;
  private picking = false;
  /** What was asked for before the scene existed. */
  private pending: (() => void) | null = null;

  private readonly events_: StageEvents;

  constructor(events: StageEvents) {
    super("hack-stage");
    this.events_ = events;
  }

  preload() {
    this.load.image("field", fieldUrl);
  }

  create() {
    this.add.image(0, 0, "field").setOrigin(0).setDisplaySize(FIELD.width, FIELD.height);
    this.beam = this.add.graphics();
    this.nodes = SPOTS.nodes.map((spot, slot) => {
      const { x, y } = at(spot);
      const ring = this.add.circle(x, y, 74, tone(hk.color.green), 0.14).setStrokeStyle(6, tone(hk.color.green));
      ring.setInteractive({ useHandCursor: true }).on("pointerdown", () => {
        if (this.picking) this.events_.onPick(slot);
      });
      const label = this.add.text(x, y, "", { fontFamily: FONT, fontSize: `${hk.fs[40]}px`, fontStyle: "bold", color: hk.color.white, stroke: hk.color.bg, strokeThickness: 8 }).setOrigin(0.5);
      const pulse = this.tweens.add({ targets: ring, scale: 1.18, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut", delay: slot * 160 });
      return { ring, label, pulse };
    });
    const v = at(SPOTS.victim);
    this.victim = {
      ring: this.add.circle(v.x, v.y, 80, tone(hk.color.red), 0.16).setStrokeStyle(6, tone(hk.color.red)),
      name: this.add.text(v.x, v.y - 104, "", { fontFamily: FONT, fontSize: `${hk.fs[30]}px`, fontStyle: "bold", color: hk.color.errText, backgroundColor: hk.color.errPanel, padding: { x: 14, y: 6 } }).setOrigin(0.5),
    };
    this.tweens.add({ targets: this.victim.ring, scale: 1.2, duration: 500, yoyo: true, repeat: -1 });
    this.banner = this.add.text(FIELD.width / 2, 70, "", { fontFamily: FONT, fontSize: `${hk.fs[64]}px`, fontStyle: "bold", color: hk.color.green, stroke: hk.color.bg, strokeThickness: 12 }).setOrigin(0.5).setDepth(5);
    this.idle();
    this.pending?.();
    this.pending = null;
  }

  private when(run: () => void) {
    if (this.banner) run();
    else this.pending = run;
  }

  /** Nothing to do on the network: the question is up. */
  idle() {
    this.when(() => {
      this.picking = false;
      this.beam?.clear();
      this.banner?.setText("");
      this.nodes.forEach((n) => { n.ring.setVisible(false); n.label.setText(""); });
      this.victim?.ring.setVisible(false);
      this.victim?.name.setVisible(false);
    });
  }

  /** Three machines wait to be broken into. */
  pick() {
    this.when(() => {
      this.idle();
      this.picking = true;
      this.say("CHỌN 1 MÁY ĐỂ XÂM NHẬP", hk.color.green);
      this.nodes.forEach((n, slot) => {
        n.ring.setVisible(true).setAlpha(1).setStrokeStyle(6, tone(hk.color.green)).setFillStyle(tone(hk.color.green), 0.14);
        n.label.setText(String(slot + 1)).setColor(hk.color.white).setAlpha(1).setScale(1);
        n.pulse.resume();
      });
    });
  }

  /** The player chose a machine: the line goes out while the server answers. */
  breach(slot: number) {
    this.when(() => {
      this.picking = false;
      this.say("ĐANG XÂM NHẬP...", hk.color.cyan);
      this.nodes.forEach((n, index) => { if (index !== slot) { n.ring.setAlpha(0.25); n.label.setAlpha(0.25); } n.pulse.pause(); });
      this.line(at(SPOTS.me), at(SPOTS.nodes[slot]), hk.color.cyan, 350);
    });
  }

  /** What the machine held. */
  reveal(slot: number, text: string, kind: StageTone) {
    this.when(() => {
      const color = kind === "gain" ? hk.color.yellow : kind === "hack" ? hk.color.red : hk.color.dim;
      const node = this.nodes[slot];
      this.picking = false;
      this.nodes.forEach((n, index) => { n.pulse.pause(); n.ring.setVisible(true).setAlpha(index === slot ? 1 : 0.2); n.label.setAlpha(index === slot ? 1 : 0.2); });
      node.ring.setStrokeStyle(8, tone(color)).setFillStyle(tone(color), 0.22);
      node.label.setText(text).setColor(color).setScale(0);
      this.tweens.add({ targets: node.label, scale: 1.5, duration: 420, ease: "Back.easeOut" });
      this.say(kind === "gain" ? `LẤY ĐƯỢC ${text}` : kind === "hack" ? "TÌM THẤY LỆNH HACK!" : "MÁY TRỐNG", color);
      if (kind === "gain") this.carry(at(SPOTS.nodes[slot]), 5, hk.color.yellow);
    });
  }

  /** A hack command: the game aimed it at a classmate, the player has to guess the password. */
  guess(name: string) {
    this.when(() => {
      this.picking = false;
      this.nodes.forEach((n) => { n.ring.setVisible(false); n.label.setText(""); });
      this.victim?.ring.setVisible(true);
      this.victim?.name.setText(name).setVisible(true);
      this.say("DÒ MẬT KHẨU", hk.color.red);
      this.line(at(SPOTS.me), at(SPOTS.victim), hk.color.red, 500);
    });
  }

  /** How the guess went. */
  hackResult(ok: boolean, text: string) {
    this.when(() => {
      this.say(text, ok ? hk.color.yellow : hk.color.pink);
      if (ok) {
        this.cameras.main.flash(260, 255, 200, 60);
        this.carry(at(SPOTS.victim), 10, hk.color.yellow);
      } else {
        this.cameras.main.shake(320, 0.008);
        this.beam?.clear();
      }
    });
  }

  /** Somebody took coins from this player. */
  alarm(text: string) {
    this.when(() => {
      this.cameras.main.shake(450, 0.012);
      this.cameras.main.flash(300, 255, 60, 80);
      const note = this.add.text(FIELD.width / 2, FIELD.height - 90, text, { fontFamily: FONT, fontSize: `${hk.fs[40]}px`, fontStyle: "bold", color: hk.color.errText, backgroundColor: hk.color.errPanel, padding: { x: 24, y: 12 } }).setOrigin(0.5).setDepth(6);
      this.tweens.add({ targets: note, alpha: 0, delay: 2200, duration: 500, onComplete: () => note.destroy() });
    });
  }

  private say(text: string, color: string) {
    if (!this.banner) return;
    this.banner.setText(text).setColor(color).setScale(0.7);
    this.tweens.add({ targets: this.banner, scale: 1, duration: 220, ease: "Back.easeOut" });
  }

  /** Draws the connection from one machine to another, growing over `ms`. */
  private line(from: { x: number; y: number }, to: { x: number; y: number }, color: string, ms: number) {
    const beam = this.beam;
    if (!beam) return;
    const grow = { t: 0 };
    this.tweens.add({
      targets: grow, t: 1, duration: ms, ease: "Sine.easeOut",
      onUpdate: () => {
        beam.clear().lineStyle(8, tone(color), 0.9).lineBetween(from.x, from.y, from.x + (to.x - from.x) * grow.t, from.y + (to.y - from.y) * grow.t);
      },
    });
  }

  /** Data cubes fly home, one after another. */
  private carry(from: { x: number; y: number }, count: number, color: string) {
    const home = at(SPOTS.me);
    for (let i = 0; i < count; i++) {
      const cube = this.add.rectangle(from.x, from.y, 28, 28, tone(color)).setStrokeStyle(3, tone(hk.color.white)).setAlpha(0);
      this.tweens.add({ targets: cube, x: home.x, y: home.y, angle: 270, alpha: { from: 1, to: 1 }, delay: 250 + i * 90, duration: 650, ease: "Sine.easeIn", onComplete: () => cube.destroy() });
    }
  }
}

export type HackStage = Pick<HackScene, "idle" | "pick" | "breach" | "reveal" | "guess" | "hackResult" | "alarm"> & { destroy: () => void };

/** The only door between the room and the Phaser network. */
export function startHackStage(parent: HTMLElement, events: StageEvents): HackStage {
  const scene = new HackScene(events);
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent,
    width: FIELD.width,
    height: FIELD.height,
    banner: false,
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene,
  });
  return {
    idle: () => scene.idle(),
    pick: () => scene.pick(),
    breach: (slot) => scene.breach(slot),
    reveal: (slot, text, kind) => scene.reveal(slot, text, kind),
    guess: (name) => scene.guess(name),
    hackResult: (ok, text) => scene.hackResult(ok, text),
    alarm: (text) => scene.alarm(text),
    destroy: () => game.destroy(true),
  };
}
