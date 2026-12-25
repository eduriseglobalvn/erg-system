/* The frame of the after-sign-in greeting (TET-BO-SUNG.md section 4): themes draw the card, this does the rest. */
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import type { SxProps, Theme } from "@mui/material/styles";

import { canMove, createStage, loadDecoded } from "./motion";

const SECONDS = 5;

type Props = {
  onShown: () => void;
  /** Fetched and decoded before the popup opens; one that fails means no popup (still owed). */
  images?: string[];
  /** Styles of the whole layer: ".tet-scrim", "[data-tet-card]" (give it a width), ".tet-close" (the button). */
  sx?: SxProps<Theme>;
  /** Animate the card in; return its length in ms (the countdown starts after). Not called under reduced motion. */
  enter?: (card: HTMLElement) => number | void;
  /** `left` seconds remain (5 at open is not reported). Also runs under reduced motion: change state, not motion. */
  tick?: (card: HTMLElement, left: number) => void;
  /** Animate the card away; return its length in ms (900 at most). Not called under reduced motion. */
  leave?: (card: HTMLElement) => number | void;
  /** `titleId` goes on the heading; `close` is the countdown button, place it once. */
  children: (slots: { titleId: string; close: ReactNode; left: number }) => ReactNode;
};

const TYPING = "textarea, select, [contenteditable]:not([contenteditable='false']), input:not([type='button'], [type='submit'], [type='reset'], [type='image'], [type='checkbox'], [type='radio'])";

/** A quiz or another modal has the screen, or someone is typing: opening would take the focus. */
function blocked() {
  if (document.documentElement.hasAttribute("data-erg-quiz-active")) return true;
  const focus = document.activeElement;
  if (focus?.matches(TYPING) && !focus.closest("[data-tet-greeting]")) return true;
  return [...document.querySelectorAll('[role="dialog"][aria-modal="true"], .MuiDialog-root, .MuiDrawer-modal')].some(
    (el) => !el.closest("[data-tet-greeting], .MuiModal-hidden"),
  );
}

export function GreetingPopup({ onShown, images = [], sx, enter, tick, leave, children }: Props) {
  const [view, setView] = useState<"waiting" | "open" | "closing" | "done">("waiting");
  const [ready, setReady] = useState(false);
  const [left, setLeft] = useState(SECONDS);
  const root = useRef<HTMLDivElement>(null);
  const before = useRef<Element | null>(null);
  const titleId = useId();

  useEffect(() => {
    let live = true;
    Promise.all(images.map(loadDecoded)).then(() => live && setReady(true), () => undefined);
    return () => void (live = false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the drawings of one popup do not change
  }, []);

  useEffect(() => {
    if (view !== "waiting" || !ready) return;
    let id: ReturnType<typeof setTimeout>;
    const look = () => {
      if (blocked()) id = setTimeout(look, 1000);
      else setView("open");
    };
    id = setTimeout(look, 600);
    return () => clearTimeout(id);
  }, [view, ready]);

  useLayoutEffect(() => {
    if (view !== "open") return;
    const box = root.current!;
    const card = box.querySelector<HTMLElement>("[data-tet-card]")!;
    const button = box.querySelector<HTMLButtonElement>(".tet-close")!;
    const stage = createStage();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ms = SECONDS * 1000;
    let since = 0;
    let shown = false;

    const close = () => setView("closing");
    const stop = () => {
      if (timer === undefined) return;
      clearTimeout(timer);
      timer = undefined;
      ms = Math.max(1, Math.round(ms - (Date.now() - since)));
    };
    // The clock runs only once the card is fully shown and while the tab is visible.
    const start = () => {
      if (timer !== undefined || !shown || document.hidden) return;
      since = Date.now();
      timer = setTimeout(() => {
        timer = undefined;
        ms -= ms % 1000 || 1000;
        const next = ms / 1000;
        setLeft(next);
        tick?.(card, next);
        if (next <= 0) close();
        else start();
      }, ms % 1000 || 1000);
    };

    before.current = document.activeElement;
    button.focus();
    onShown();
    let entering = 0;
    if (canMove() && enter) entering = Math.min(1200, enter(card) || 0);
    else stage.run(card, [{ opacity: 0 }, { opacity: 1 }], 200);
    stage.run(box.querySelector(".tet-scrim")!, [{ opacity: 0 }, { opacity: 1 }], 200);
    const settled = setTimeout(() => {
      shown = true;
      start();
    }, entering);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "Tab") {
        event.preventDefault();
        const items = [...card.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input, [tabindex]:not([tabindex='-1'])")];
        items[(items.indexOf(document.activeElement as HTMLElement) + (event.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
      }
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element;
      if (target.closest(".tet-close") || !card.contains(target)) close();
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    // A modal or quiz that turns up later wins: hide at once, reopen with a fresh clock.
    const watch = new MutationObserver(() => {
      if (!blocked()) return;
      if (box.contains(document.activeElement)) (before.current as HTMLElement | null)?.focus?.();
      setLeft(SECONDS);
      setView("waiting");
    });
    watch.observe(document.documentElement, { attributeFilter: ["class", "aria-modal", "role", "data-erg-quiz-active"], attributes: true, childList: true, subtree: true });
    document.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    box.addEventListener("click", onClick);
    return () => {
      clearTimeout(timer);
      clearTimeout(settled);
      watch.disconnect();
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
      box.removeEventListener("click", onClick);
      stage.finish();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- new callbacks from the parent must not restart the clock
  }, [view]);

  useLayoutEffect(() => {
    if (view !== "closing") return;
    const box = root.current!;
    const back = before.current;
    if (back instanceof HTMLElement && back !== document.body && back.isConnected) back.focus({ preventScroll: true });
    else (document.activeElement as HTMLElement | null)?.blur?.();
    const card = box.querySelector<HTMLElement>("[data-tet-card]")!;
    const stage = createStage();
    let ms = canMove() && leave ? Math.min(900, leave(card) || 0) : 0;
    if (ms) stage.run(box.querySelector(".tet-scrim")!, [{ opacity: 1 }, { opacity: 0 }], ms);
    else {
      ms = 200;
      stage.run(box, [{ opacity: 1 }, { opacity: 0 }], ms);
    }
    const gone = setTimeout(() => setView("done"), ms);
    return () => {
      clearTimeout(gone);
      stage.finish();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  if (view === "waiting" || view === "done") return null;
  const closing = view === "closing";

  return createPortal(
    <Box
      aria-hidden={closing || undefined}
      aria-labelledby={titleId}
      aria-modal={closing ? undefined : true}
      data-tet-greeting
      ref={root}
      role="dialog"
      sx={[
        { display: "flex", inset: 0, overflow: "auto", position: "fixed", zIndex: (theme: Theme) => theme.zIndex.snackbar + 1, "& .tet-scrim": { bgcolor: "rgba(40, 16, 12, 0.6)", inset: 0, position: "fixed" }, "& [data-tet-card]": { m: "auto", maxWidth: "calc(100vw - 32px)", position: "relative" }, "& .tet-close": { fontVariantNumeric: "tabular-nums", minHeight: 44, minWidth: 132 } },
        ...(Array.isArray(sx) ? sx : [sx]),
        // The page underneath is usable from the instant it closes; the animation is only decoration.
        closing && { overflow: "hidden", pointerEvents: "none" },
      ]}
    >
      <div className="tet-scrim" />
      <div data-tet-card>
        {children({ titleId, left, close: <Button aria-label="Đóng" className="tet-close" disableFocusRipple disabled={closing} variant="contained">Đóng ({left}s)</Button> })}
      </div>
    </Box>,
    document.body,
  );
}
