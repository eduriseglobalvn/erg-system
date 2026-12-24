// The only door between the LMS and the board: three.js is fetched here, and only when the machine can draw it.
import { startFlatTown } from "@/features/games/town/engine/town-stage-2d";
import { townSeason } from "@/features/games/town/engine/town-season";
import type { StageView, TownStage } from "@/features/games/town/engine/town-stage";

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Starts the board in `parent`: 3D where WebGL works, the flat board otherwise, and the flat board from then on
 * when the graphics context is lost in the middle of a game. `?flat` in the address asks for the flat board.
 */
export async function startTown(parent: HTMLElement): Promise<TownStage> {
  let view: StageView = { tokens: [], owners: {} };
  let stage: TownStage = startFlatTown(parent);
  let gone = false;
  const flat = () => {
    stage.destroy();
    stage = startFlatTown(parent);
    stage.setView(view);
  };

  if (!new URLSearchParams(window.location.search).has("flat") && hasWebGL()) {
    try {
      const { startTown3d } = await import("@/features/games/town/engine/town-stage-3d");
      if (!gone) {
        stage.destroy();
        stage = startTown3d(parent, flat, townSeason(new Date(), new URLSearchParams(window.location.search).get("scene")));
      }
    } catch {
      // No WebGL after all, or the 3D code did not load: the flat board is already there.
    }
  }

  return {
    get kind() {
      return stage.kind;
    },
    setView: (next) => {
      view = next;
      stage.setView(next);
    },
    roll: (dice) => stage.roll(dice),
    settled: () => stage.settled(),
    destroy: () => {
      gone = true;
      stage.destroy();
    },
  };
}
