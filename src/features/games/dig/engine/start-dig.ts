// The only door between the LMS and the board: three.js is fetched here, and only when the machine can draw it.
import type { DigEvents, DigStage } from "@/features/games/dig/engine/dig-stage";
import { startFlatDig } from "@/features/games/dig/engine/dig-stage-2d";
import type { DigData } from "@/features/games/game-types";

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Starts the board in `parent`: the flat board at once, then 3D over it where WebGL works, as soon as the 3D board has
 * drawn its first picture, and the flat board again when the graphics context is lost or the frames come too slowly.
 * `?flat` in the address asks for the flat board. `onKind` is told every time the kind of board changes.
 */
export function startDig(parent: HTMLElement, events: DigEvents, onKind: (kind: DigStage["kind"]) => void): DigStage {
  let view: DigData | null = null;
  let held = -1;
  let cursor = -1;
  let gone = false;
  let stage: DigStage = startFlatDig(parent, events);
  /** The 3D board while it is still getting ready behind the flat one. */
  let coming: DigStage | null = null;
  const hand = (to: DigStage) => {
    if (view) to.setView(view, held);
    to.setCursor(cursor);
  };
  const flat = () => {
    if (gone) return;
    (coming ?? stage).destroy();
    if (coming) coming = null;
    else {
      stage = startFlatDig(parent, events);
      hand(stage);
    }
    onKind("2d");
  };

  if (!new URLSearchParams(window.location.search).has("flat") && hasWebGL()) {
    import("@/features/games/dig/engine/dig-stage-3d")
      .then(({ startDig3d }) => {
        if (gone) return;
        coming = startDig3d(parent, events, flat, () => {
          if (gone || !coming) return;
          stage.destroy();
          stage = coming;
          coming = null;
          onKind("3d");
        });
        hand(coming);
      })
      // No WebGL after all, or the 3D code did not load: the flat board is already there.
      .catch(() => gone || onKind("2d"));
  } else onKind("2d");

  return {
    get kind() {
      return stage.kind;
    },
    setView: (next, inHand) => {
      view = next;
      held = inHand;
      stage.setView(next, inHand);
      coming?.setView(next, inHand);
    },
    setCursor: (cell) => {
      cursor = cell;
      stage.setCursor(cell);
      coming?.setCursor(cell);
    },
    destroy: () => {
      gone = true;
      coming?.destroy();
      stage.destroy();
    },
  };
}
