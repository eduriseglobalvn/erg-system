import * as Phaser from "phaser";

import type { ClimbInput } from "@/features/games/climb/engine/climb-physics";
import { CLIMB_MAPS, type MapId } from "@/features/games/climb/engine/climb-level";
import { ClimbScene, VIEW, type ClimbEvents } from "@/features/games/climb/engine/climb-scene";

export type ClimbGame = {
  press: (key: keyof ClimbInput, down: boolean) => void;
  restart: () => void;
  /** Ends the round opened by `onRound`; returns the height the player ends up at, in meters. */
  finishRound: (correct: number) => number;
  fps: () => number;
  destroy: () => void;
};

/** The only door between the LMS and the game engine. */
export function startClimb(parent: HTMLElement, map: MapId, events: ClimbEvents): ClimbGame {
  // Sharp on desktop, but never more pixels than the art has; weak phones stay at the base size.
  const wanted = (parent.clientWidth * window.devicePixelRatio) / VIEW.width;
  const renderScale = Math.min(1.5, Math.max(1, wanted));
  const scene = new ClimbScene(CLIMB_MAPS[map], renderScale, events);
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent,
    width: Math.round(VIEW.width * renderScale),
    height: Math.round(VIEW.height * renderScale),
    transparent: false,
    banner: false,
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene,
  });
  return {
    press: (key, down) => {
      scene.touch[key] = down;
    },
    restart: () => scene.restart(),
    finishRound: (correct) => scene.finishRound(correct),
    fps: () => Math.round(game.loop.actualFps),
    destroy: () => game.destroy(true),
  };
}
