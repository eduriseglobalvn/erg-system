import { SwingControls } from "@/features/games/swing/engine/swing-controls";
import type { SwingResume } from "@/features/games/swing/engine/swing-run";
import { SwingScene, viewHeight, type SwingEvents } from "@/features/games/swing/engine/swing-scene";
import { Stage } from "@/features/games/stage";

export type SwingGame = {
  /** Ends the round opened by `onRound`; returns the height the climb goes on from, in meters. */
  finishRound: (correct: number) => number;
  jump: () => void;
  /** Stops the world while the teacher pauses the room. */
  pause: (on: boolean) => void;
  destroy: () => void;
};

/** The pictures have 1.2 pixels for one game pixel; more on the screen would only cost battery. */
const SHARPEST = 1.2;

/** The only door between the LMS and the game engine. */
export function startSwing(parent: HTMLElement, events: SwingEvents, seed = Math.floor(Math.random() * 2 ** 31), resume?: SwingResume): SwingGame {
  // Mouse, keys and thumbs go through SwingControls.
  const controls = new SwingControls(parent);
  const stage = new Stage(parent, { view: viewHeight, sharp: SHARPEST, background: 0x0b1830 });
  const scene = new SwingScene(controls, events, seed, resume);
  // A picture that does not arrive leaves the room as it is: the player reloads, the climb is kept.
  void scene.open(stage).catch((error: unknown) => console.error("Swing: the pictures did not load", error));
  return {
    finishRound: (correct) => scene.finishRound(correct),
    jump: () => controls.jump(),
    pause: (on) => stage.pause(on),
    destroy: () => {
      controls.destroy();
      stage.destroy();
    },
  };
}
