// The only door between the LMS and the beach: three.js is fetched here, and only when the machine can draw it.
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
 * Starts the beach in `parent`: 3D where WebGL works, the flat beach otherwise, and the flat beach from then on when
 * the graphics context is lost or the frames come too slowly. `?flat` in the address asks for the flat beach.
 * `onKind` is told every time the kind of beach changes.
 */
export async function startDig(parent: HTMLElement, events: DigEvents, onKind: (kind: DigStage["kind"]) => void): Promise<DigStage> {
  let view: DigData | null = null;
  let cursor = -1;
  let stage: DigStage = startFlatDig(parent, events);
  let gone = false;
  const flat = () => {
    if (gone) return;
    stage.destroy();
    stage = startFlatDig(parent, events);
    if (view) stage.setView(view, -1);
    stage.setCursor(cursor);
    onKind("2d");
  };

  if (!new URLSearchParams(window.location.search).has("flat") && hasWebGL()) {
    try {
      const { startDig3d } = await import("@/features/games/dig/engine/dig-stage-3d");
      if (!gone) {
        stage.destroy();
        stage = startDig3d(parent, events, flat);
        if (view) stage.setView(view, -1);
        stage.setCursor(cursor);
      }
    } catch {
      // No WebGL after all, or the 3D code did not load: the flat beach is already there.
    }
  }
  onKind(stage.kind);

  return {
    get kind() {
      return stage.kind;
    },
    setView: (next, origin) => {
      view = next;
      stage.setView(next, origin);
    },
    setCursor: (cell) => {
      cursor = cell;
      stage.setCursor(cell);
    },
    destroy: () => {
      gone = true;
      stage.destroy();
    },
  };
}
