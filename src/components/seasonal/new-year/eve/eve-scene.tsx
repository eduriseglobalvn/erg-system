/*
 * The fireworks as a dialog over everything: countdown to `zero`, the show, the greeting. All of it follows
 * the clock, so a hidden tab comes back at the true time. A host may fetch the art ahead with loadEveArt (art.ts).
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import type { Theme } from "@mui/material/styles";

import type { Eve } from "@/domain/seasonal/new-year-eve";
import { prefersReducedMotion } from "@/lib/platform";
import { eveSx, eveTitleSx } from "@/themes/erg-seasonal-new-year-eve";

import { Title } from "../thuyen/art";
import { EVE_FONT } from "./art";
import { COUNT } from "./show";
import { useEveShow } from "./use-eve-show";

/** Length of the fade out; keep in step with `.closing` in the theme file. */
const FADE_MS = 500;

type Props = {
  /** Midnight, in ms on the clock of `now`. */
  zero: number;
  eve: Eve;
  /** "Tiếp tục", "Bỏ qua" or Escape, once, after the fade out. The host then unmounts the scene. */
  onDone: () => void;
  /** The host's clock (the server's). */
  now?: () => number;
};

export function EveScene({ zero, eve, onDone, now = Date.now }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const drawing = useRef<HTMLDivElement>(null);
  const greet = useRef<HTMLDivElement>(null);
  const done = useRef(false);
  const fading = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [closing, setClosing] = useState(false);
  const [still] = useState(prefersReducedMotion);
  // What was left when the scene opened: someone may join at 4.
  const [left] = useState(() => Math.min(COUNT, Math.ceil((zero - now()) / 1000)));
  useEffect(() => () => clearTimeout(fading.current), []);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    if (still) return onDone();
    release.current();
    setClosing(true);
    fading.current = setTimeout(onDone, FADE_MS);
  };
  const { count, settled, stage, soundOn, toggleSound, release } = useEveShow({ root, drawing, zero, now, words: eve.words, still, onEscape: finish });

  useEffect(() => {
    if (!settled) return;
    const box = greet.current!;
    if (stage) box.style.top = `${Math.max(stage.phone ? 72 : stage.lite ? 56 : 60, stage.sky * 0.52 - box.offsetHeight / 2)}px`;
  }, [settled, stage]);

  useEffect(() => {
    if (settled) greet.current!.querySelector("button")!.focus({ preventScroll: true });
  }, [settled]);

  return createPortal(
    <Box
      aria-hidden={closing || undefined}
      aria-label="Pháo hoa giao thừa"
      aria-modal={closing ? undefined : true}
      className={still ? "still" : closing ? "closing" : undefined}
      data-eve-scene
      ref={root}
      role="dialog"
      sx={[eveSx, { zIndex: (theme: Theme) => theme.zIndex.snackbar + 2 }]}
      tabIndex={-1}
    >
      <div className="eve-stage" ref={drawing} />
      {count ? (
        <div aria-hidden className="eve-count" style={{ top: stage?.countTop }}>
          <p>Giao thừa còn</p>
          <b style={{ fontSize: stage?.numSize }}>{count}</b>
        </div>
      ) : null}
      <div className={settled ? "eve-greet on" : "eve-greet"} ref={greet}>
        {/* the small title font only has the letters of the solar greeting */}
        <Title component="h2" sx={[eveTitleSx, { "& .tn": { fontSize: "inherit" } }, !/\d{4}$/.test(eve.title) && { fontFamily: EVE_FONT }]} text={eve.title} />
        <p>
          <span>Chúc bạn một năm bình an,</span> <span>học đâu nhớ đó.</span>
        </p>
        <Button className="eve-go" disableFocusRipple onClick={finish} tabIndex={settled ? 0 : -1} variant="contained">
          Tiếp tục
        </Button>
      </div>
      <div className="eve-ctrl">
        {still ? null : (
          <Button aria-pressed={soundOn} disableFocusRipple onClick={toggleSound} variant="outlined">
            {soundOn ? "Tắt tiếng" : "Bật tiếng"}
          </Button>
        )}
        <Button disableFocusRipple onClick={finish} variant="outlined">
          Bỏ qua
        </Button>
      </div>
      <div aria-live="polite" className="eve-live">
        {stage ? (count ? `Giao thừa còn ${left} giây` : `${eve.title}!`) : ""}
      </div>
    </Box>,
    document.body,
  );
}
