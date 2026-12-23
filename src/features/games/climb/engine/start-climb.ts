import { CLIMB_MAPS, type MapId } from "@/features/games/climb/engine/climb-level";
import type { RopeMate, RopeMessage } from "@/features/games/climb/engine/climb-rope";
import { ClimbScene, KEYS, SEEN, type ClimbActivity, type ClimbEvents, type ClimbSetup } from "@/features/games/climb/engine/climb-scene";
import { SKINS } from "@/features/games/climb/engine/climb-skins";
import { Stage } from "@/features/games/climb/engine/climb-stage";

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
  const stage = new Stage(parent, SEEN, SKINS[map].shadow, KEYS);
  const scene = new ClimbScene(CLIMB_MAPS[map], events, setup);
  // A picture that does not arrive leaves the room as it is: the player reloads, the round is kept.
  void scene.open(stage).catch((error: unknown) => console.error("Climb: the pictures did not load", error));
  return {
    press: (key, down) => {
      scene.touch[key] = down;
    },
    finishRound: (correct) => scene.finishRound(correct),
    receive: (from, message) => scene.receive(from, message),
    setMates: (mates) => scene.setMates(mates),
    board: () => scene.board(),
    pause: (on) => stage.pause(on),
    activity: () => scene.activity(),
    destroy: () => stage.destroy(),
  };
}
