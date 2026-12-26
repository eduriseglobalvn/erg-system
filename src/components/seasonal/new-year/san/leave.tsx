/* Signing in: the two red doors of the house close over the sign-in page with the greeting. */
import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";

import { sanLeave, sanOnce, sanTitleSx } from "@/themes/erg-seasonal-new-year-san";

import { GreetingLine } from "../shared/greeting-line";
import type { LeaveProps } from "../types";
import { TitleFont } from "./art";

const fromLeft = keyframes`from{transform:translateX(-100%)}`;
const fromRight = keyframes`from{transform:translateX(100%)}`;
const appear = keyframes`from{opacity:0}`;

export default function Leave({ time, year }: LeaveProps) {
  const look = sanLeave(time === "evening");
  return (
    <Box aria-hidden data-testid="new-year-leave" data-time={time} sx={{ ...look.root, zIndex: (theme) => theme.zIndex.tooltip + 1 }}>
      <TitleFont />
      <Box sx={{ ...look.leaf, left: 0, ...sanOnce(fromLeft, ".55s cubic-bezier(.45,0,.2,1) backwards") }} />
      <Box sx={{ ...look.leaf, right: 0, ...sanOnce(fromRight, ".55s cubic-bezier(.45,0,.2,1) backwards") }} />
      <Box sx={{ ...look.words, ...sanOnce(appear, ".3s .5s backwards") }}>
        <GreetingLine component="h2" font="ny-title-san" sx={sanTitleSx} text={`Chúc mừng năm mới ${year}`} />
      </Box>
    </Box>
  );
}
