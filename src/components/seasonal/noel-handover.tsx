import Box from "@mui/material/Box";

import { NoelSignInArt } from "@/components/seasonal/noel-sign-in-art";
import { NoelTrainArt } from "@/components/seasonal/noel-train-art";
import { activeNoelTime } from "@/domain/seasonal/noel-season";
import { noelHandoverSx as s } from "@/themes/erg-seasonal-noel-handover";
import { noelLoginSx } from "@/themes/erg-seasonal-noel-login";

const ROWS = Array.from({ length: 7 }, (_, i) => i);

/** Above the routes after a sign-in: the train leaves and a bank of snow sweeps across while the page changes under it. */
export default function NoelHandover() {
  const time = activeNoelTime();
  return (
    <Box aria-hidden data-testid="noel-handover" sx={s.root}>
      {/* The sign-in picture holds the screen until the bank has covered it, so the page change is never seen. */}
      <Box data-testid="noel-handover-backdrop" sx={{ ...noelLoginSx.scene(time === "evening"), ...s.backdrop(time) }}>
        <NoelSignInArt time={time} />
      </Box>
      <Box sx={{ ...noelLoginSx.trainAt, ...s.train }}>
        <Box sx={noelLoginSx.trainArt}>
          <NoelTrainArt rolling time={time} />
        </Box>
      </Box>
      <Box sx={s.bank}>
        {[true, false].map((back) => ROWS.map((i) => (["left", "right"] as const).map((side) => <Box key={`${back}${side}${i}`} sx={s.lump(time, side, i, back)} />)))}
        <Box sx={s.core(time)} />
      </Box>
    </Box>
  );
}
