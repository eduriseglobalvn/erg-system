import * as Phaser from "phaser";

import { SwingControls } from "@/features/games/swing/engine/swing-controls";
import type { SwingResume } from "@/features/games/swing/engine/swing-run";
import { SwingScene, type SwingEvents } from "@/features/games/swing/engine/swing-scene";

export type SwingGame = {
  /** Ends the round opened by `onRound`; returns the height the climb goes on from, in meters. */
  finishRound: (correct: number) => number;
  jump: () => void;
  /** Stops the world while the teacher pauses the room. */
  pause: (on: boolean) => void;
  destroy: () => void;
};

/** The pictures have 1.2 pixels for one game pixel; more on the screen would only cost battery. */
const SHARPEST = 1.5;

/** The only door between the LMS and the game engine. */
export function startSwing(parent: HTMLElement, events: SwingEvents, seed = Math.floor(Math.random() * 2 ** 31), resume?: SwingResume): SwingGame {
  const controls = new SwingControls(parent);
  const scene = new SwingScene(controls, events, seed, resume);
  const ratio = Math.min(SHARPEST, window.devicePixelRatio);
  const size = () => [Math.max(1, Math.round(parent.clientWidth * ratio)), Math.max(1, Math.round(parent.clientHeight * ratio))] as const;
  const [width, height] = size();
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent,
    width,
    height,
    banner: false,
    audio: { noAudio: true },
    // Mouse, keys and thumbs go through SwingControls.
    input: { mouse: false, touch: false, keyboard: false },
    scale: { mode: Phaser.Scale.NONE },
    scene,
  });
  // The canvas always covers its parent, whatever the shape of the screen.
  const cover = () => Object.assign(game.canvas.style, { width: "100%", height: "100%", display: "block" });
  const resized = new ResizeObserver(() => {
    if (!game.isBooted) return;
    game.scale.resize(...size());
    cover();
  });
  game.events.once(Phaser.Core.Events.READY, cover);
  resized.observe(parent);
  return {
    finishRound: (correct) => scene.finishRound(correct),
    jump: () => controls.jump(),
    pause: (on) => {
      if (on) scene.scene.pause();
      else scene.scene.resume();
    },
    destroy: () => {
      resized.disconnect();
      controls.destroy();
      game.destroy(true);
    },
  };
}
