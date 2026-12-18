import * as Phaser from "phaser";

import { CLIMB_MAPS, type MapId } from "@/features/games/climb/engine/climb-level";
import type { RopeMate, RopeMessage } from "@/features/games/climb/engine/climb-rope";
import { ClimbScene, VIEW, type ClimbActivity, type ClimbEvents, type ClimbSetup } from "@/features/games/climb/engine/climb-scene";

export type ClimbGame = {
  press: (key: keyof ClimbScene["touch"], down: boolean) => void;
  /** Ends the round opened by `onRound`; returns the height the player ends up at, in meters, or null while a roped mate is still answering. */
  finishRound: (correct: number) => number | null;
  /** Hands over a message of a roped mate's screen. */
  receive: (from: string, message: RopeMessage) => void;
  setMates: (mates: readonly RopeMate[]) => void;
  /** Back after a lost connection: rides on a mate who went ahead. */
  board: () => void;
  pause: (on: boolean) => void;
  activity: () => ClimbActivity;
  destroy: () => void;
};

/** The only door between the LMS and the game engine. */
export function startClimb(parent: HTMLElement, map: MapId, events: ClimbEvents, setup: ClimbSetup = {}): ClimbGame {
  // Sharp on desktop, but never more pixels than the art has; weak phones stay at the base size.
  const wanted = (parent.clientWidth * window.devicePixelRatio) / VIEW.width;
  const renderScale = Math.min(1.5, Math.max(1, wanted));
  const scene = new ClimbScene(CLIMB_MAPS[map], renderScale, events, setup);
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent,
    width: Math.round(VIEW.width * renderScale),
    height: Math.round(VIEW.height * renderScale),
    transparent: false,
    banner: false,
    audio: { noAudio: true },
    // Covers the whole window: a screen that is not 16:9 loses a strip of scenery instead of showing empty bands.
    scale: { mode: Phaser.Scale.ENVELOP, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene,
  });
  return {
    press: (key, down) => {
      scene.touch[key] = down;
    },
    finishRound: (correct) => scene.finishRound(correct),
    receive: (from, message) => scene.receive(from, message),
    setMates: (mates) => scene.setMates(mates),
    board: () => scene.board(),
    pause: (on) => {
      if (on) scene.scene.pause();
      else scene.scene.resume();
    },
    activity: () => scene.activity(),
    destroy: () => game.destroy(true),
  };
}
