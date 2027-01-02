import Box from "@mui/material/Box";
import type { ReactNode } from "react";

import { ergTrackBg } from "@/themes/erg-enterprise-tokens";

const SIZE = 216;
const WIDTH = 10;
const R = (SIZE - WIDTH) / 2;
const LENGTH = 2 * Math.PI * R;

/** Ring around the clock: how much of the shift has gone by. Green once the day is punched out. */
export function ShiftRing({ children, done, progress }: { children: ReactNode; done: boolean; progress: number }) {
  return (
    <Box sx={{ flexShrink: 0, height: SIZE, mx: "auto", position: "relative", width: SIZE }}>
      <Box aria-hidden component="svg" sx={{ color: done ? "success.main" : "primary.main", display: "block", transform: "rotate(-90deg)" }} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <Box component="circle" cx={SIZE / 2} cy={SIZE / 2} r={R} sx={{ fill: "none", stroke: ergTrackBg, strokeWidth: WIDTH }} />
        {progress > 0 ? <Box component="circle" cx={SIZE / 2} cy={SIZE / 2} r={R} strokeDasharray={`${LENGTH * Math.min(1, progress)} ${LENGTH}`} sx={{ fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeWidth: WIDTH }} /> : null}
      </Box>
      <Box sx={{ display: "grid", inset: 0, placeContent: "center", position: "absolute", textAlign: "center" }}>{children}</Box>
    </Box>
  );
}
