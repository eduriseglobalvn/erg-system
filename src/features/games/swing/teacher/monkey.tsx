// The climbing monkey's face, for the teacher's screens.
import Box from "@mui/material/Box";

import headUrl from "@/features/games/swing/assets/head-0.webp";

/** The monkey's head, `size` pixels high; the second team gets a warmer tint so the two read apart. */
export function Monkey({ size, red = false }: { size: number; pose?: "idle" | "jump"; red?: boolean }) {
  return <Box component="img" src={headUrl} alt="" aria-hidden sx={{ display: "block", flex: "none", height: size, width: "auto", filter: red ? "hue-rotate(-35deg) saturate(1.4)" : undefined }} />;
}
