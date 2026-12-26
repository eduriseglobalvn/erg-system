/* Motion helpers for the themes: WAAPI, transform and opacity only (Safari 15), still under reduced motion. */
import { useEffect, useState, type RefObject } from "react";

import { prefersReducedMotion } from "@/lib/platform";

export const canMove = () => !prefersReducedMotion() && typeof Element.prototype.animate === "function";

export const loadDecoded = (src: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const image = new Image();
    // Safari can refuse decode() for a picture it has loaded fine.
    image.onload = () => void Promise.resolve(image.decode?.()).then(() => done(image), () => done(image));
    image.onerror = fail;
    image.src = src;
  });

export type Stage = ReturnType<typeof createStage>;

/** One story. `finish` cancels it and runs the clean-ups, leaving the static drawing: always the right end state. */
export function createStage() {
  let running: Animation[] = [];
  let cleanups: Array<() => void> = [];
  function finish() {
    const animations = running;
    const undo = cleanups;
    running = [];
    cleanups = [];
    animations.forEach((animation) => {
      animation.onfinish = null;
      animation.cancel();
    });
    undo.forEach((clean) => clean());
  }
  return {
    finish,
    /** The first animation started decides when the story ends, so give them all the same duration. */
    run(el: Element, frames: Keyframe[], options: number | KeyframeAnimationOptions) {
      if (typeof el.animate !== "function") return undefined;
      const animation = el.animate(frames, typeof options === "number" ? { duration: options, fill: "both" } : options);
      running.push(animation);
      if (running.length === 1) animation.onfinish = finish;
      return animation;
    },
    onEnd(clean: () => void) {
      cleanups.push(clean);
    },
  };
}

/** Closing a layer: focus returns to where it was, or leaves the layer for the body. */
export function giveFocusBack(el: Element | null) {
  if (el instanceof HTMLElement && el !== document.body && el.isConnected) el.focus({ preventScroll: true });
  else (document.activeElement as HTMLElement | null)?.blur?.();
}

/** Tab and Shift+Tab go round `items`; from outside them, to the first or the last. */
export function tabWithin(event: KeyboardEvent, items: HTMLElement[]) {
  event.preventDefault();
  const at = items.indexOf(document.activeElement as HTMLElement);
  const next = at < 0 ? (event.shiftKey ? items.length - 1 : 0) : (at + (event.shiftKey ? -1 : 1) + items.length) % items.length;
  items[next]?.focus();
}

/** False while the tab is hidden or the element is off screen: pause looping motion then. */
export function useOnScreen(ref: RefObject<Element | null>) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    let inView = true;
    const update = () => setShown(inView && !document.hidden);
    const watcher = typeof IntersectionObserver === "function" && ref.current
      ? new IntersectionObserver((entries) => {
          inView = entries[entries.length - 1]!.isIntersecting;
          update();
        })
      : null;
    if (ref.current) watcher?.observe(ref.current);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      watcher?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [ref]);
  return shown;
}
