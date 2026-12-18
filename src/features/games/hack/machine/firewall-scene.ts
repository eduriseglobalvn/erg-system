import * as Phaser from "phaser";

import type { DoorState, MachineView } from "@/features/games/game-types";
import fieldUrl from "@/features/games/hack/assets/firewall-field.webp?url";
import { hk } from "@/features/games/hack/hack-tokens";

export const FIELD = { width: 1600, height: 900 } as const;

/** Where the name tags sit in the render, in % of the picture (printed by scripts/game-art/firewall/scene.py). */
const SPOTS = {
  me: { x: 42.5, y: 51.2 },
  foes: [{ x: 21.5, y: 39.2 }, { x: 72.2, y: 49.7 }, { x: 77.1, y: 30.5 }, { x: 24.9, y: 23.8 }],
  server: { x: 51.4, y: 4 },
} as const;

const tone = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;
const DOOR_COLOR: Record<DoorState, string> = { EMPTY: hk.color.strike, LOCKED: hk.color.cyan, STRONG: hk.color.green, BROKEN: hk.color.red };
const FONT = "'Be Vietnam Pro', sans-serif";

type Tag = { box: Phaser.GameObjects.Container; name: Phaser.GameObjects.Text; pips: Phaser.GameObjects.Graphics };

export type FieldEvents = { onPickTarget: (playerId: string) => void };

/** The class network: the rendered field, a tag over each machine with its doors, and the bot carrying data home. */
export class FirewallScene extends Phaser.Scene {
  private tags: Tag[] = [];
  private mine: Tag | null = null;
  private server: Phaser.GameObjects.Text | null = null;
  private view: MachineView | null = null;
  private ids: string[] = [];

  private readonly listeners: FieldEvents;

  constructor(listeners: FieldEvents) {
    super("firewall");
    this.listeners = listeners;
  }

  preload() {
    this.load.image("field", fieldUrl);
  }

  create() {
    this.add.image(0, 0, "field").setOrigin(0).setDisplaySize(FIELD.width, FIELD.height);
    this.mine = this.makeTag(SPOTS.me, true);
    this.tags = SPOTS.foes.map((spot, index) => {
      const tag = this.makeTag(spot, false);
      tag.box.setSize(220, 64).setInteractive({ useHandCursor: true }).on("pointerdown", () => {
        const id = this.ids[index];
        if (id) this.listeners.onPickTarget(id);
      });
      return tag;
    });
    this.server = this.add
      .text(at(SPOTS.server).x, at(SPOTS.server).y, "", { fontFamily: FONT, fontSize: `${hk.fs[26]}px`, color: hk.color.amberSoft, backgroundColor: hk.color.amberBg, padding: { x: 14, y: 6 } })
      .setOrigin(0.5, 0);
    if (this.view) this.show(this.view);
  }

  show(view: MachineView) {
    this.view = view;
    if (!this.mine || !this.server) return;
    this.paint(this.mine, "Máy của bạn", view.doors, view.holes.length, false);
    this.ids = view.targets.slice(0, SPOTS.foes.length).map((target) => target.playerId);
    this.tags.forEach((tag, index) => {
      const target = view.targets[index];
      tag.box.setVisible(Boolean(target));
      if (target) this.paint(tag, target.displayName, target.doors, target.holes, target.shielded);
    });
    const { locks, broken } = view.finale;
    this.server.setText(locks ? `Máy chủ tổng · ${broken}/${locks} khóa đã phá` : "Máy chủ tổng");
  }

  /** The bot flies a glowing data cube from a machine (or the class server, "SYSTEM") home. */
  carryHome(fromPlayerId: string | null) {
    const index = fromPlayerId ? this.ids.indexOf(fromPlayerId) : -1;
    const from = at(fromPlayerId === "SYSTEM" ? SPOTS.server : index >= 0 ? SPOTS.foes[index] : SPOTS.me);
    const home = at(SPOTS.me);
    const cube = this.add.rectangle(from.x, from.y + 60, 34, 34, tone(hk.color.green)).setStrokeStyle(3, tone(hk.color.mint));
    this.tweens.add({ targets: cube, x: home.x, y: home.y + 90, angle: 180, duration: 1100, ease: "Sine.easeInOut", onComplete: () => cube.destroy() });
  }

  private makeTag(spot: { x: number; y: number }, mine: boolean): Tag {
    const { x, y } = at(spot);
    const name = this.add.text(0, 0, "", { fontFamily: FONT, fontSize: `${mine ? hk.fs[24] : hk.fs[22]}px`, fontStyle: "bold", color: mine ? hk.color.yellow : hk.color.white }).setOrigin(0.5, 1);
    const pips = this.add.graphics();
    const box = this.add.container(x, y - 12, [name, pips]);
    return { box, name, pips };
  }

  private paint(tag: Tag, label: string, doors: readonly DoorState[], holes: number, shielded: boolean) {
    tag.name.setText(shielded ? `${label} · đang che` : label).setAlpha(shielded ? 0.6 : 1);
    tag.pips.clear();
    const marks = [...doors.map((door) => DOOR_COLOR[door]), ...Array.from({ length: holes }, () => hk.color.red)];
    const left = -(marks.length * 26) / 2;
    marks.forEach((color, index) => {
      const hole = index >= doors.length;
      tag.pips.fillStyle(tone(color), 1);
      if (hole) tag.pips.fillCircle(left + index * 26 + 11, 14, 8);
      else tag.pips.fillRoundedRect(left + index * 26, 4, 22, 20, 4);
    });
  }
}

function at(spot: { x: number; y: number }) {
  return { x: (spot.x / 100) * FIELD.width, y: (spot.y / 100) * FIELD.height };
}
