import Box from "@mui/material/Box";

import { noel } from "@/themes/erg-seasonal-noel";
import { noelSnowSx } from "@/themes/erg-seasonal-noel-flake";

export function NoelSnow() {
  return Array.from({ length: 28 }, (_, i) => <Box key={i} sx={noelSnowSx(i)} />);
}

/** Full-screen sunset village behind the other auth screens, with snow. */
export function NoelLoginScene() {
  return (
    <Box aria-hidden sx={{ inset: 0, overflow: "hidden", pointerEvents: "none", position: "absolute" }}>
      <Box alt="" component="img" src={noel.scene} sx={{ bottom: 0, height: { xs: "46%", md: "auto" }, left: 0, maxHeight: "70%", objectFit: "cover", objectPosition: { xs: "78% 100%", md: "50% 100%" }, position: "absolute", width: "100%" }} />
      <NoelSnow />
    </Box>
  );
}
