// The arrow at the edge of the screen for a ball thrown from outside it. Pure, so it can be tested; nothing here allocates.
import { THROWER } from "@/features/games/climb/engine/climb-hazards";

/** What the camera shows: its middle and size, in the scene's coordinates (y grows downwards). */
export type View = { x: number; y: number; width: number; height: number };
export type Mark = { x: number; y: number; angle: number };

/** How far the arrow stays in from the edge. On the sides it also keeps below the height panel and above the touch buttons, as shares of the screen. */
export const MARK = { inset: 60, top: 0.42, bottom: 0.28 } as const;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export const inView = (view: View, x: number, y: number) => Math.abs(x - view.x) <= view.width / 2 && Math.abs(y - view.y) <= view.height / 2;

/** Puts `mark` on the edge of the view, pointing at the spot. False when the spot is on screen and needs no arrow. */
export function edgeMark(view: View, x: number, y: number, mark: Mark): boolean {
  if (inView(view, x, y)) return false;
  const top = view.y - view.height / 2;
  const bottom = view.y + view.height / 2;
  const half = view.width / 2 - MARK.inset;
  mark.x = clamp(x, view.x - half, view.x + half);
  if (Math.abs(x - view.x) > view.width / 2) mark.y = clamp(y, top + view.height * MARK.top, bottom - view.height * MARK.bottom);
  else mark.y = y < view.y ? top + MARK.inset : bottom - MARK.inset;
  mark.angle = Math.atan2(y - mark.y, x - mark.x);
  return true;
}

/** Will the ball, `from` seconds after the throw, still cross the view? */
export function ballComes(view: View, thrower: { x: number; h: number; facing: 1 | -1 }, from: number): boolean {
  const flight = Math.min(THROWER.ballSeconds, THROWER.period - THROWER.windUp);
  for (let t = from; t <= flight; t += 0.1) {
    if (inView(view, thrower.x + thrower.facing * THROWER.speed * t, -(thrower.h + THROWER.handHeight + THROWER.lift * t - (THROWER.gravity * t * t) / 2))) return true;
  }
  return false;
}
