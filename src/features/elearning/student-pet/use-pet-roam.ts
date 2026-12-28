import { useEffect, useRef, useState, type RefObject } from "react";

import { clearest, visibleControls } from "@/features/elearning/student-pet/pet-clear-spot";

type Point = { x: number; y: number };
/** `from`: where it stands in the page's layout; it is moved from there to `spot` by a transform, which stays smooth while the page is busy. */
export type Roam = { from: Point; spot: Point; moving: boolean; facing: 1 | -1; ms: number };

const SPEED = 2.2; // its own widths a second, so the feet keep up with the ground at any size
const REST_MS: [number, number] = [5_000, 11_000];
const EDGE = 8;
const ROAM_CHOICES = 6;

/** Part of the free width it crosses at least, and how far up or down it drifts for every pixel across: a run reads as sideways. */
const MIN_RUN = 0.3;
const SLOPE = 0.15;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Where the PET runs next: a good way to the left or right on about the same line, in the lower half so it stays off the page's headings and filters. */
export function roamTarget(random: () => number, from: Point, view: { width: number; height: number }, size: { width: number; height: number }, bottomGap: number): Point {
  const maxX = Math.max(EDGE, view.width - size.width - EDGE);
  const maxY = Math.max(EDGE, view.height - size.height - bottomGap);
  const minY = Math.min(maxY, Math.round(view.height * 0.5));
  const least = (maxX - EDGE) * MIN_RUN;
  // The spots far enough on its left, then those on its right, as one line.
  const left = Math.max(0, from.x - least - EDGE);
  const right = Math.max(0, maxX - from.x - least);
  const at = random() * (left + right);
  const x = clamp(at < left ? EDGE + at : from.x + least + (at - left), EDGE, maxX);
  return { x: Math.round(x), y: Math.round(clamp(from.y + (random() * 2 - 1) * SLOPE * Math.abs(x - from.x), minY, maxY)) };
}

/** Time of a run at SPEED, kept between a hop and a few seconds. */
export const roamMs = (from: Point, to: Point, width: number) => Math.round(clamp((Math.hypot(to.x - from.x, to.y - from.y) / (SPEED * width)) * 1000, 400, 4_000));

/**
 * The PET wanders by itself (owner 24/12/2026, from stage 2): it rests a while, then runs to a new spot and rests again.
 * Null while it stands where the student left it. While not `enabled` it stays where it is; `clear` hands the place back to the student's drag.
 */
export function usePetRoam(enabled: boolean, box: RefObject<HTMLElement | null>, bottomGap: number): [Roam | null, () => void] {
  const [roam, setRoam] = useState<Roam | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!enabled) return;
    const standing = box.current;
    const rest = () => REST_MS[0] + Math.random() * (REST_MS[1] - REST_MS[0]);
    const step = () => {
      const el = box.current;
      if (!el || document.hidden) { timer.current = window.setTimeout(step, rest()); return; }
      const rect = el.getBoundingClientRect();
      const from = { x: rect.left, y: rect.top };
      // A few places it could run to; it takes the one that hides the fewest buttons.
      const size = { width: rect.width, height: rect.height };
      const targets = Array.from({ length: ROAM_CHOICES }, () => roamTarget(Math.random, from, { width: window.innerWidth, height: window.innerHeight }, size, bottomGap));
      const to = clearest(targets, size, visibleControls(el));
      const ms = roamMs(from, to, rect.width);
      // Pin it where it stands first (it may be anchored by right/bottom, which cannot animate to left/top), then run.
      setRoam({ from, spot: from, moving: false, facing: to.x < from.x ? -1 : 1, ms: 0 });
      timer.current = window.setTimeout(() => {
        setRoam({ from, spot: to, moving: true, facing: to.x < from.x ? -1 : 1, ms });
        timer.current = window.setTimeout(() => {
          setRoam((r) => (r ? { ...r, moving: false } : r));
          timer.current = window.setTimeout(step, rest());
        }, ms);
      }, 50);
    };
    timer.current = window.setTimeout(step, rest());
    return () => {
      window.clearTimeout(timer.current);
      // Stopped in the middle of a run (the student tapped it): it stays where it is on the screen. Taken off the page (the shop): it comes back where the run ended.
      const rect = standing?.isConnected ? standing.getBoundingClientRect() : null;
      setRoam((r) => {
        if (!r) return r;
        const here = rect ? { x: rect.left, y: rect.top } : r.spot;
        return { ...r, from: here, spot: here, moving: false, ms: 0 };
      });
    };
  }, [enabled, box, bottomGap]);

  return [roam && !enabled ? { ...roam, moving: false } : roam, () => setRoam(null)];
}
