// Bé Giọt, the player of a student without a hatched PET, as a still picture for the screens around the game.
import Box from "@mui/material/Box";
import { useMemo } from "react";

import { SHEET, buddySheet } from "@/features/games/pop/engine/pop-sheet";

export function PopBuddy({ size, seat = 0 }: { size: number; seat?: number }) {
  // The sheet is drawn once per colour; a page without a canvas (a test) shows an empty box of the same size.
  const picture = useMemo(() => buddySheet(seat)?.toDataURL() ?? "", [seat]);
  return <Box aria-hidden sx={{ flex: "none", width: size, height: size, backgroundImage: picture ? `url(${picture})` : "none", backgroundSize: `${size * SHEET.columns}px ${size * SHEET.rows}px`, backgroundPosition: "0 0" }} />;
}
