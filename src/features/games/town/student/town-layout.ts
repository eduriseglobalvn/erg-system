// How the screens share the window with the board.
import { useEffect, useState } from "react";

import type { Insets } from "@/features/games/town/engine/town-view";

/** `wide`: one column at the left. A phone held upright (`tall`) has bars above and below, one on its side (`low`) a bar at each side. */
export type TownLayout = { kind: "wide" | "tall" | "low"; scale: number; insets: Insets };

/** Width of the column and the room around it, before scaling. */
export const COLUMN = 214;
const COLUMN_ROOM = COLUMN + 22;
/** The column is drawn for this height and grows or shrinks with the window. */
const COLUMN_HEIGHT = 640;

export function townLayout(width: number, height: number): TownLayout {
  if (width < 900 || height < 520) {
    return width < height
      ? { kind: "tall", scale: 1, insets: { left: 0, top: 200, right: 0, bottom: 190 } }
      : { kind: "low", scale: 1, insets: { left: 216, top: 4, right: 206, bottom: 4 } };
  }
  const scale = Math.min(1.45, Math.max(0.8, Math.min(height / COLUMN_HEIGHT, width / 950)));
  return { kind: "wide", scale, insets: { left: Math.round(COLUMN_ROOM * scale), top: 6, right: 8, bottom: 6 } };
}

export function useTownLayout(): TownLayout {
  const read = () => townLayout(window.innerWidth, window.innerHeight);
  const [layout, setLayout] = useState(read);
  useEffect(() => {
    const measure = () => setLayout(read());
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  return layout;
}
