import * as Phaser from "phaser";

import type { MachineView } from "@/features/games/game-types";
import { FIELD, FirewallScene, type FieldEvents } from "@/features/games/hack/machine/firewall-scene";

export type FirewallGame = {
  show: (view: MachineView) => void;
  carryHome: (fromPlayerId: string | null) => void;
  destroy: () => void;
};

/** The only door between the room and the Phaser field. */
export function startFirewall(parent: HTMLElement, events: FieldEvents): FirewallGame {
  const scene = new FirewallScene(events);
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
    show: (view) => scene.show(view),
    carryHome: (from) => {
      if (scene.sys.isActive()) scene.carryHome(from);
    },
    destroy: () => game.destroy(true),
  };
}
