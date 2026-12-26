/* Signing in: a gust carries petals and blossoms across the screen. */
import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";

import { MAI_CELL, maiLeave, maiSprite, maiStill } from "@/themes/erg-seasonal-new-year-mai";

import { GreetingLine } from "../shared/greeting-line";
import type { LeaveProps } from "../types";
import { TitleFont } from "./art";

const fly = keyframes`from{transform:translate(-20vw,0) rotate(0)}to{transform:translate(135vw,-60px) rotate(420deg)}`;

export default function Leave({ time, year }: LeaveProps) {
  return (
    <Box aria-hidden data-testid="new-year-leave" data-time={time} sx={{ ...maiLeave.root, zIndex: (theme) => theme.zIndex.tooltip + 1 }}>
      <TitleFont />
      {Array.from({ length: 36 }, (_, i) => {
        const size = i % 7 ? 22 + ((i * 29) % 50) : 70 + ((i * 13) % 80);
        return <Box component="span" key={i} sx={{ ...maiSprite(i % 7 ? MAI_CELL.petal + (i % 3) : i % 8), animation: `${fly} ${620 + ((i * 47) % 150)}ms ${(i * 31) % 100}ms cubic-bezier(.45,.05,.55,.95) both`, left: -size, top: `${(i / 36) * 105 - 4}%`, width: size, [maiStill]: { display: "none" } }} />;
      })}
      <Box sx={maiLeave.words}>
        <GreetingLine component="h2" font="ny-title-mai" sx={maiLeave.greeting} text={`Chúc mừng năm mới ${year}`} />
      </Box>
    </Box>
  );
}
