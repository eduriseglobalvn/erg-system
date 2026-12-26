/* Leaving the sign-in page: the boat sails off while the page changes underneath. */
import Box from "@mui/material/Box";

import { thLeaveSx } from "@/themes/erg-seasonal-new-year-thuyen";

import type { LeaveProps } from "../types";
import { art, Title } from "./art";

// This chunk is fetched on the sign-in page: ask for the picture now, the overlay only lasts 1.2 s.
new Image().src = art("boat", true);

export default function Leave({ time, year }: LeaveProps) {
  const sx = thLeaveSx(time === "evening");
  return (
    <Box aria-hidden data-testid="new-year-leave" sx={sx.root}>
      <Box sx={sx.greeting}>
        <Title sx={{ fontSize: "inherit" }} text={`Chúc mừng năm mới ${year}`} />
      </Box>
      <Box alt="" component="img" src={art("boat", true)} sx={sx.boat} />
    </Box>
  );
}
