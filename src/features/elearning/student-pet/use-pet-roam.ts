import { useEffect, useRef, useState, type RefObject } from "react";

type Point = { x: number; y: number };
export type Roam = { spot: Point; moving: boolean; facing: 1 | -1; ms: number };

const SPEED = 150; // px a second: a trot, not a dash
const REST_MS: [number, number] = [6_000, 14_000];
const EDGE = 8;

/** Where the PET runs next: anywhere across the width, in the lower half so it stays off the page's headings and filters. */
export function roamTarget(random: () => number, view: { width: number; height: number }, size: { width: number; height: number }, bottomGap: number): Point {
  const maxX = Math.max(EDGE, view.width - size.width - EDGE);
  const maxY = Math.max(EDGE, view.height - size.height - bottomGap);
  const minY = Math.min(maxY, Math.round(view.height * 0.5));
  return { x: Math.round(EDGE + random() * (maxX - EDGE)), y: Math.round(minY + random() * (maxY - minY)) };
}

/** Time of a run at SPEED, kept between a hop and a few seconds. */
export const roamMs = (from: Point, to: Point) => Math.round(Math.max(500, Math.min(4_000, (Math.hypot(to.x - from.x, to.y - from.y) / SPEED) * 1000)));

/**
 * The PET wanders by itself (owner 24/12/2026, from stage 2): it rests a while, then runs to a new spot and rests again.
 * Null while it stands where the student left it. While not `enabled` it stays at its last spot; `clear` hands the place back to the student's drag.
 */
export function usePetRoam(enabled: boolean, box: RefObject<HTMLElement | null>, bottomGap: number): [Roam | null, () => void] {
  const [roam, setRoam] = useState<Roam | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!enabled) return;
    const rest = () => REST_MS[0] + Math.random() * (REST_MS[1] - REST_MS[0]);
    const step = () => {
      const el = box.current;
      if (!el || document.hidden) { timer.current = window.setTimeout(step, rest()); return; }
      const rect = el.getBoundingClientRect();
      const from = { x: rect.left, y: rect.top };
      const to = roamTarget(Math.random, { width: window.innerWidth, height: window.innerHeight }, { width: rect.width, height: rect.height }, bottomGap);
      const ms = roamMs(from, to);
      // Pin it where it stands first (it may be anchored by right/bottom, which cannot animate to left/top), then run.
      setRoam({ spot: from, moving: false, facing: to.x < from.x ? -1 : 1, ms: 0 });
      timer.current = window.setTimeout(() => {
        setRoam({ spot: to, moving: true, facing: to.x < from.x ? -1 : 1, ms });
        timer.current = window.setTimeout(() => {
          setRoam((r) => (r ? { ...r, moving: false } : r));
          timer.current = window.setTimeout(step, rest());
        }, ms);
      }, 50);
    };
    timer.current = window.setTimeout(step, rest());
    return () => window.clearTimeout(timer.current);
  }, [enabled, box, bottomGap]);

  return [roam && !enabled ? { ...roam, moving: false, ms: 0 } : roam, () => setRoam(null)];
}
