// A player on the teacher's screens: a die on a coin. The second table of a pair gets the warmer colour.
import CasinoIcon from "@mui/icons-material/Casino";
import Box from "@mui/material/Box";

import { INK, SEAT_COLORS } from "@/features/games/town/engine/town-board";

export function TownAvatar({ size, red = false }: { size: number; pose?: "idle" | "jump"; red?: boolean }) {
  return (
    <Box aria-hidden sx={{ flex: "none", width: size, height: size, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: SEAT_COLORS[red ? 0 : 2], color: INK, border: "2px solid rgba(255,255,255,.7)" }}>
      <CasinoIcon sx={{ fontSize: size * 0.62 }} />
    </Box>
  );
}
