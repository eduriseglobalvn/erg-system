import { useEffect, useState, type RefObject } from "react";

export type Spot = { x: number; y: number };
type Rect = { left: number; top: number; right: number; bottom: number };

/** Buttons, links and tabs only: a whole card that opens on tap is taller than this and stays usable beside the PET. */
const CONTROL_MAX_HEIGHT = 72;
const CONTROLS = "button, a[href], [role='button'], [role='tab'], input, textarea";
const SETTLE_MS = 400;
/** The PET's drawing leaves the sides of its box empty. */
const SIDE = 0.22;

/** The buttons on screen now, without the PET's own. */
export function visibleControls(own: HTMLElement | null): Rect[] {
  return [...document.querySelectorAll<HTMLElement>(CONTROLS)].flatMap((el) => {
    if (own?.contains(el)) return [];
    const { left, top, right, bottom } = el.getBoundingClientRect();
    const shown = right > left && bottom > top && bottom - top <= CONTROL_MAX_HEIGHT && bottom > 0 && top < window.innerHeight;
    return shown ? [{ left, top, right, bottom }] : [];
  });
}

/** How much of the page's buttons the PET hides at a spot, in whole buttons (1.5 = one and a half). */
export function hiddenControls(spot: Spot, size: { width: number; height: number }, controls: readonly Rect[]): number {
  const left = spot.x + size.width * SIDE;
  const right = spot.x + size.width * (1 - SIDE);
  return controls.reduce((sum, c) => {
    const w = Math.min(right, c.right) - Math.max(left, c.left);
    const h = Math.min(spot.y + size.height, c.bottom) - Math.max(spot.y, c.top);
    return w > 0 && h > 0 ? sum + (w * h) / ((c.right - c.left) * (c.bottom - c.top)) : sum;
  }, 0);
}

/** The bodies of the other PETs on screen, whatever their height. */
const otherPets = (own: HTMLElement): Rect[] =>
  [...document.querySelectorAll<HTMLElement>("[data-pet-body]")].filter((el) => !own.contains(el)).map((el) => el.getBoundingClientRect());

/** The first of the spots that hides the least. */
export function clearest(spots: readonly Spot[], size: { width: number; height: number }, controls: readonly Rect[]): Spot {
  return spots.reduce((best, spot) => (hiddenControls(spot, size, controls) < hiddenControls(best, size, controls) ? spot : best));
}

/**
 * Where a PET that nobody has placed waits: the bottom corner on `side`, or the nearest place along the lower half of the screen that
 * hides no button; the one on the left also keeps off the other PET. Looked at again after a scroll, a resize, or whenever the page's content changes. While not `enabled` it keeps its
 * last place; null until there is one.
 */
export function usePetClearSpot(enabled: boolean, box: RefObject<HTMLElement | null>, bottomGap: number, edge: number, side: "left" | "right" = "right"): Spot | null {
  const [spot, setSpot] = useState<Spot | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let timer = 0;
    const look = () => {
      const el = box.current;
      if (!el) return;
      const size = { width: el.offsetWidth, height: el.offsetHeight };
      const maxX = window.innerWidth - size.width - edge;
      const maxY = window.innerHeight - size.height - bottomGap;
      const xs = (side === "right" ? [1, 0, 0.75, 0.5, 0.25] : [0, 1, 0.25, 0.5, 0.75]).map((share) => Math.round(edge + (maxX - edge) * share));
      const spots = [0, 0.5, 1].flatMap((up) => xs.map((x) => ({ x, y: Math.round(Math.max(0, maxY - up * size.height)) })));
      const next = clearest(spots, size, side === "right" ? visibleControls(el) : [...visibleControls(el), ...otherPets(el)]);
      setSpot((now) => (now?.x === next.x && now.y === next.y ? now : next));
    };
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(look, SETTLE_MS);
    };
    later();
    // Capture: the phone shell scrolls an inner box, and its scroll events do not bubble.
    const events = ["scroll", "resize"] as const;
    events.forEach((name) => window.addEventListener(name, later, { capture: true, passive: true }));
    const page = new MutationObserver(later);
    page.observe(document.body, { childList: true, subtree: true });
    return () => {
      page.disconnect();
      window.clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, later, { capture: true }));
    };
  }, [enabled, box, bottomGap, edge, side]);

  return spot;
}
