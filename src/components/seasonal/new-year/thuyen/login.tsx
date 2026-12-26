/* The river in front of the sign-in card: boats on both banks, a mai bough, the greeting on a painted sign. */
import { useEffect, useState } from "react";
import Box from "@mui/material/Box";

import { thLoginSx } from "@/themes/erg-seasonal-new-year-thuyen";

import { useOnScreen } from "../shared/motion";
import type { LoginProps } from "../types";
import { Art, Img, Place, Title, useIds, useSize } from "./art";

/** The sign-in card's width. */
const CARD = 420;
let introPlayed = false;

function Scene({ w, h, phone, night }: { w: number; h: number; phone: boolean; night: boolean }) {
  const ids = useIds();
  const side = (w - CARD) / 2;
  const k = Math.max(0.42, side / 700);
  const bough = Math.min(720, side * 1.34);
  return (
    <>
      <Img h={h} name={night ? "river-eve" : "river-day"} phone={phone} preserveAspectRatio="xMidYMax slice" w={w} x={0} y={0} />
      {phone ? (
        <>
          <g className="th-mine"><Place k={0.47} lamps={night} phone pots={6} wy={h - 62} x={-205} /></g>
          <g className="th-mine"><Place flip k={0.5} lamps={night} phone pots={6} wy={h - 14} x={w - 190} /></g>
          <Img h={206} name="bough" phone w={240} x={-96} y={-34} />
        </>
      ) : (
        <>
          <g className="th-mine"><Place k={k} lamps={night} pots={6} wy={h * 0.78} x={side + 30 - 880 * k} /></g>
          <g className="th-mine"><Place flip k={k * 1.14} lamps={night} pots={6} wy={h * 0.91} x={w - side - 40 - 6 * k} /></g>
          {bough > 0 ? <Img filter={night ? `url(#${ids}dusk)` : undefined} h={bough * 0.86} name="bough" w={bough} x={-bough * 0.09} y={-bough * 0.1} /> : null}
        </>
      )}
    </>
  );
}

export default function Login({ greeting, phone, time }: LoginProps) {
  const sx = thLoginSx(phone);
  const [ref, { w, h }] = useSize();
  const onScreen = useOnScreen(ref);
  const [intro] = useState(() => !introPlayed);
  useEffect(() => void (introPlayed = true), []);
  return (
    <Box data-testid="new-year-scene" sx={sx.root}>
      <Box aria-hidden className={onScreen ? undefined : "th-paused"} ref={ref} sx={{ inset: 0, position: "absolute" }}>
        {w > 0 ? (
          <Art className={intro ? "th-intro" : ""} h={h} overflow="hidden" w={w}>
            {() => <Scene h={h} night={time === "evening"} phone={phone} w={w} />}
          </Art>
        ) : null}
      </Box>
      <Box sx={sx.sign}>
        <Title sx={sx.greeting} text={greeting} />
      </Box>
    </Box>
  );
}
