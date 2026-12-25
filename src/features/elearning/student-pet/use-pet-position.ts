import { useEffect, useRef, useState, type PointerEvent } from "react";

import { getPersistedJsonValue, setPersistedJsonValue } from "@/stores/persisted-store";

type Point = { x: number; y: number };

const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max));
const fitSize = (share: number, min: number, max: number) => Math.round(Math.max(min, Math.min(max, Math.min(window.innerWidth, window.innerHeight) * share)));

/** The floating PET's size: a share of the screen's short side, kept between min and max, following a resize or a turned phone. */
export function usePetSize(share: number, min: number, max: number) {
  const [size, setSize] = useState(() => fitSize(share, min, max));
  useEffect(() => {
    const fit = () => setSize(fitSize(share, min, max));
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [share, min, max]);
  return size;
}

/** Drag the floating PET anywhere; the drop point is kept per account and place ("Thả ra là PET ở lại đó"). */
export function usePetPosition(storageKey: string, width: number, height: number) {
  const [saved, setSaved] = useState<Point | null>(() => getPersistedJsonValue<Point | null>(storageKey, null));
  const drag = useRef<{ dx: number; dy: number; startX: number; startY: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);

  const fit = (p: Point): Point => ({ x: clamp(p.x, window.innerWidth - width), y: clamp(p.y, window.innerHeight - height) });
  const position = saved ? fit(saved) : null;

  const handlers = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      const box = e.currentTarget.getBoundingClientRect();
      drag.current = { dx: e.clientX - box.left, dy: e.clientY - box.top, startX: e.clientX, startY: e.clientY, moved: false };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d) return;
      // A few pixels of jitter is still a tap.
      if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 6) return;
      // Capture only once it is a drag, so a plain tap still clicks the button inside.
      if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId);
      d.moved = true;
      setSaved(fit({ x: e.clientX - d.dx, y: e.clientY - d.dy }));
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      drag.current = null;
      if (!d?.moved) return;
      justDragged.current = true;
      // The click that may follow is dispatched before this runs.
      window.setTimeout(() => { justDragged.current = false; }, 0);
      setPersistedJsonValue(storageKey, fit({ x: e.clientX - d.dx, y: e.clientY - d.dy }));
    },
    onPointerCancel: () => { drag.current = null; },
  };

  /** True once right after a drag, so the click that ends it does not open the panel. */
  const consumeDrag = () => {
    const was = justDragged.current;
    justDragged.current = false;
    return was;
  };

  /** Puts the PET at a point without saving it (where it roamed to, before a drag starts from there). */
  const place = (p: Point) => setSaved(fit(p));

  return { position, handlers, consumeDrag, place };
}
