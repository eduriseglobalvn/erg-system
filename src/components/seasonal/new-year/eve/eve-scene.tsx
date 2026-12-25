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
import { useEveShow } from "./use-eve-show";

type Props = {
  /** Midnight, in ms on the clock of `now`. */
  zero: number;
  eve: Eve;
  /** "Tiếp tục", "Bỏ qua" or Escape, once. The host then unmounts the scene. */
  onDone: () => void;
  /** The host's clock (the server's). */
  now?: () => number;
};

export function EveScene({ zero, eve, onDone, now = Date.now }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const drawing = useRef<HTMLDivElement>(null);
  const greet = useRef<HTMLDivElement>(null);
  const done = useRef(false);
  const [still] = useState(prefersReducedMotion);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };
  const { count, settled, stage, soundOn, toggleSound } = useEveShow({ root, drawing, zero, now, words: eve.words, still, onEscape: finish });

  useEffect(() => {
    if (!settled) return;
    const box = greet.current!;
    if (stage) box.style.top = `${Math.max(stage.phone ? 72 : 60, stage.sky * 0.52 - box.offsetHeight / 2)}px`;
  }, [settled, stage]);

  useEffect(() => {
    if (settled) greet.current!.querySelector("button")!.focus({ preventScroll: true });
  }, [settled]);

  return createPortal(
    <Box
      aria-label="Pháo hoa giao thừa"
      aria-modal
      className={still ? "still" : undefined}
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
        <Button aria-pressed={soundOn} disableFocusRipple onClick={toggleSound} variant="outlined">
          {soundOn ? "Tắt tiếng" : "Bật tiếng"}
        </Button>
        <Button disableFocusRipple onClick={finish} variant="outlined">
          Bỏ qua
        </Button>
      </div>
      <div aria-live="polite" className="eve-live">
        {stage ? (count ? "Giao thừa còn 10 giây" : `${eve.title}!`) : ""}
      </div>
    </Box>,
    document.body,
  );
}
