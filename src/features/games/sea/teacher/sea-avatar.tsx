// A player on the teacher's screens: a boat on a coin. The second pair of two gets the warmer colour.
import DirectionsBoatIcon from "@mui/icons-material/DirectionsBoat";
import Box from "@mui/material/Box";

export function SeaAvatar({ size, red = false }: { size: number; pose?: "idle" | "jump"; red?: boolean }) {
  return (
    <Box aria-hidden sx={{ flex: "none", width: size, height: size, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: red ? "hsl(14, 90%, 62%)" : "hsl(200, 85%, 62%)", color: "rgba(20,30,70,1)", border: "2px solid rgba(255,255,255,.7)" }}>
      <DirectionsBoatIcon sx={{ width: size * 0.62, height: size * 0.62 }} />
    </Box>
  );
}
