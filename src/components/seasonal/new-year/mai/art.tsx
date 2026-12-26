/* Baked layers of "Cành mai nở": the title font, the flower atlas and where each bloom sits. */
import { useEffect, useState, type ImgHTMLAttributes } from "react";
import Box from "@mui/material/Box";
import GlobalStyles from "@mui/material/GlobalStyles";
import { keyframes, type SxProps, type Theme } from "@mui/material/styles";

import { maiFontFace, maiSprite, maiStill } from "@/themes/erg-seasonal-new-year-mai";

import { loadDecoded } from "../shared/motion";

export const TitleFont = () => <GlobalStyles styles={maiFontFace} />;

/** A bud bursting into a blossom. */
export const open = keyframes`0%{opacity:0;transform:translate(-50%,-50%) scale(.3) rotate(-35deg)}`;
export const once = (value: string) => ({ animation: value, [maiStill]: { animation: "none" } });

/** True once every picture is decoded (or has failed), so the art arrives whole and its entrance is seen. */
export function useDecoded(...urls: string[]) {
  const key = urls.join(" ");
  const [done, setDone] = useState("");
  useEffect(() => {
    let live = true;
    void Promise.all(key.split(" ").map((src) => loadDecoded(src).catch(() => undefined))).then(() => live && setDone(key));
    return () => void (live = false);
  }, [key]);
  return done === key;
}

/** Decorative picture; a failed one disappears and leaves the plain ground. */
export function Layer(props: ImgHTMLAttributes<HTMLImageElement>) {
  const [failed, setFailed] = useState(false);
  return failed ? null : <img alt="" draggable={false} onError={() => setFailed(true)} {...props} />;
}

const percent = (value: number) => `${+(value * 100).toFixed(2)}%`;

/** One atlas cell centred on (x, y), fractions of the parent; `d` is a fraction of the parent's width. */
export function Sprite({ cell, x, y, d, rot = 0, sx, ...data }: { cell: number; x: number; y: number; d: number; rot?: number; sx?: SxProps<Theme>; "data-flower"?: string }) {
  return (
    <Box
      component="span"
      sx={[maiSprite(cell), { left: percent(x), top: percent(y), transform: `translate(-50%,-50%) rotate(${rot}rad)`, width: percent(d) }, ...(Array.isArray(sx) ? sx : [sx])]}
      {...data}
    />
  );
}

/* Positions from docs/design/tet-tay/mai-layout.json: [x, y, pose, rotation]. */
export type Spot = readonly [number, number, number, number];
export const LOGIN = {
  left: { d: 0.08, flowers: [[0.139, 0.167, 0, -0.3], [0.24, 0.317, 1, 0], [0.075, 0.333, 2, 0.3], [0.111, 0.561, 5, -0.3], [0.25, 0.106, 7, 0], [0.038, 0.133, 3, 0.3]] as Spot[], bud: [0.322, 0.521, 2, -0.2] as Spot },
  right: { d: 0.076, flowers: [[0.917, 0.413, 1, -0.3], [0.79, 0.564, 0, 0], [0.807, 0.264, 2, 0.3], [0.91, 0.722, 4, -0.3], [0.733, 0.669, 3, 0], [0.972, 0.383, 7, 0.3]] as Spot[], bud: [0.681, 0.626, 1, 0.2] as Spot },
  phone: { d: 0.122, flowers: [[0.09, 0.972, 0, -0.3], [0.63, 0.946, 1, 0], [0.88, 0.969, 5, 0.3]] as Spot[], buds: [[0.24, 0.747, 2, -0.2], [0.76, 0.737, 1, 0.2]] as Spot[] },
  petals: [[0.07, 0.93], [0.13, 0.97], [0.21, 0.9], [0.27, 0.95], [0.33, 0.98], [0.68, 0.96], [0.74, 0.92], [0.81, 0.97], [0.9, 0.91], [0.95, 0.95]],
};
/** Six places on the student's branch: [x, y] per layout, then pose and turn of the open flower. */
export const STUDENT = {
  desktop: { d: 0.076, at: [[0.4385, 0.607], [0.551, 0.227], [0.6385, 0.717], [0.732, 0.487], [0.82, 0.747], [0.889, 0.217]] },
  phone: { d: 0.127, at: [[0.109, 0.32], [0.256, 0.109], [0.432, 0.311], [0.578, 0.101], [0.744, 0.32], [0.881, 0.139]] },
  pose: [[0, -0.15], [1, 0.2], [2, -0.3], [7, 0.25], [1, -0.4], [0, 0.3]],
};
export const STAFF = {
  desktop: { d: 0.077, at: [[0.557, 0.56, 0, -0.2], [0.676, 0.42, 1, 0.25], [0.762, 0.6, 2, -0.2], [0.849, 0.3, 7, 0.25], [0.838, 0.8, 4, -0.2]] as Spot[] },
  phone: { d: 0.158, at: [[0.754, 0.56, 0, -0.2], [0.868, 0.6, 2, 0.25], [0.916, 0.3, 7, -0.2]] as Spot[] },
};
