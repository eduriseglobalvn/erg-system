// The only door between the LMS and the board: three.js is fetched here, and only when the machine can draw it.
import { startFlatTown } from "@/features/games/town/engine/town-stage-2d";
import { townSeason } from "@/features/games/town/engine/town-season";
import { EMPTY_VIEW, type StageView, type TownStage } from "@/features/games/town/engine/town-stage";
import type { Insets } from "@/features/games/town/engine/town-view";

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
  const query = new URLSearchParams(window.location.search);
  const season = townSeason(new Date(), query.get("scene"));
  let view: StageView = EMPTY_VIEW;
  let insets: Insets = { left: 0, top: 0, right: 0, bottom: 0 };
  let stage: TownStage = startFlatTown(parent, season);
  let gone = false;
  const flat = () => {
    stage.destroy();
    stage = startFlatTown(parent, season);
    stage.setInsets(insets);
    stage.setView(view);
  };

  if (!query.has("flat") && hasWebGL()) {
    try {
      const { startTown3d } = await import("@/features/games/town/engine/town-stage-3d");
      if (!gone) {
        stage.destroy();
        stage = startTown3d(parent, flat, season);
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
    setInsets: (next) => {
      insets = next;
      stage.setInsets(next);
    },
    roll: (dice) => stage.roll(dice),
    pay: (from, to) => stage.pay(from, to),
    destroy: () => {
      gone = true;
      stage.destroy();
    },
  };
}
