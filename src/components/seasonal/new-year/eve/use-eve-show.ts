/* The life of one show: painter, clock, sound, focus and keys, from mount to unmount. */
import { useLayoutEffect, useRef, useState, type RefObject } from "react";

import { giveFocusBack, tabWithin } from "../shared/motion";
import { loadEveArt, peekEveArt } from "./art";
import { createPainter } from "./paint";
import { COUNT, GREET, SHOW_END } from "./show";
import { createSound, type Sound } from "./sound";
import type { Stage } from "./stage";

type Args = {
  root: RefObject<HTMLElement | null>;
  drawing: RefObject<HTMLDivElement | null>;
  zero: number;
  now: () => number;
  words: string[];
  still: boolean;
  onEscape: () => void;
};

type View = { count: number; settled: boolean; stage: Stage | null };

export function useEveShow({ root, drawing, zero, now, words, still, onEscape }: Args) {
  const sound = useRef<Sound | null>(null);
  const release = useRef(() => {});
  const latest = useRef({ now, onEscape });
  const [soundOn, setSoundOn] = useState(false);
  const [view, setView] = useState<View>({ count: COUNT, settled: false, stage: null });

  useLayoutEffect(() => {
    latest.current = { now, onEscape };
  });

  useLayoutEffect(() => {
    const box = root.current!;
    // with the art already here the stage is built once
    const ready = peekEveArt();
    const painter = createPainter(drawing.current!, ready, { words, still });
    const before = document.activeElement;
    box.focus({ preventScroll: true });
    let live = true;
    let raf = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let resizing: ReturnType<typeof setTimeout> | undefined;
    let drawn: number | null = null;
    let last = (latest.current.now() - zero) / 1000;
    let frameAt = 0;
    let frames = 0;
    let spent = 0;

    function frame(time?: number) {
      const t = (latest.current.now() - zero) / 1000;
      // a slow machine draws fewer sparks
      if (time && frameAt) {
        spent += time - frameAt;
        frames++;
        if (spent > 1000) {
          if (spent / frames > 24) painter.slowDown();
          spent = frames = 0;
        }
      }
      frameAt = time ?? 0;
      sound.current?.between(last, t, painter.show());
      last = t;
      const count = t < 0 ? Math.min(COUNT, Math.ceil(-t)) : 0;
      const settled = t >= (still ? 0 : GREET);
      const stage = painter.stage();
      setView((old) => (old.count === count && old.settled === settled && old.stage === stage ? old : { count, settled, stage }));
      if (!still) {
        painter.render(t);
        if (t < SHOW_END) raf = requestAnimationFrame(frame);
        return;
      }
      // one still picture per counted second, then the one of the fireworks
      if (count !== drawn) painter.render(t);
      drawn = count;
      if (t < 0) timer = setTimeout(frame, 200);
    }
    const stop = () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      frameAt = 0;
    };
    const redraw = () => {
      stop();
      drawn = null;
      if (!document.hidden) frame();
    };
    // a turned phone needs the other picture; the same one is not laid out twice
    let pictured = ready;
    const fetchArt = () =>
      loadEveArt().then(
        (art) => {
          if (!live || art === pictured) return;
          pictured = art;
          painter.setArt(art);
          redraw();
        },
        () => undefined,
      );
    const onResize = () => {
      clearTimeout(resizing);
      resizing = setTimeout(() => {
        painter.resize();
        redraw();
        void fetchArt();
      }, 120);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        latest.current.onEscape();
      } else if (event.key === "Tab") tabWithin(event, [...box.querySelectorAll<HTMLButtonElement>("button:not([tabindex='-1'])")]);
    };

    // Hands keys and focus back to the page, once: at unmount, or earlier while the scene fades out.
    let held = true;
    release.current = () => {
      if (!held) return;
      held = false;
      document.removeEventListener("keydown", onKey, true);
      sound.current?.close();
      sound.current = null;
      giveFocusBack(before);
    };

    redraw();
    // until the art is here (or if it never is) the show runs over a bare night sky
    if (!ready) void fetchArt();
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("visibilitychange", redraw);
    window.addEventListener("resize", onResize);
    return () => {
      live = false;
      stop();
      clearTimeout(resizing);
      document.removeEventListener("visibilitychange", redraw);
      window.removeEventListener("resize", onResize);
      release.current();
      painter.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one show per midnight
  }, [zero]);

  const toggleSound = () => {
    if (sound.current) {
      sound.current.close();
      sound.current = null;
    } else sound.current = createSound();
    setSoundOn(Boolean(sound.current));
  };

  return { ...view, soundOn, toggleSound, release };
}
