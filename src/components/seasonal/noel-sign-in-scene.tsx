import Box from "@mui/material/Box";
import { useEffect, useState } from "react";

import { preloadNoelHandover, useNoelHandover } from "@/components/seasonal/noel-handover-store";
import { NoelSnow } from "@/components/seasonal/noel-login-scene";
import { NoelSignInArt } from "@/components/seasonal/noel-sign-in-art";
import { NoelTrainArt } from "@/components/seasonal/noel-train-art";
import type { NoelTime } from "@/domain/seasonal/noel-season";
import { NOEL_ART } from "@/themes/erg-seasonal-noel";
import { noelLoginSx as s } from "@/themes/erg-seasonal-noel-login";

/** Sign-in page only: the village by day or evening, its windows lighting up, and the train that pulls in and waits. */
export default function NoelSignInScene({ time }: { time: NoelTime }) {
  const leaving = useNoelHandover();
  const [rolling, setRolling] = useState(true);
  // Fetched now so the hand-over can start the moment the sign-in succeeds.
  useEffect(() => void preloadNoelHandover(), []);
  const evening = time === "evening";
  return (
    <Box aria-hidden sx={s.scene(evening)}>
      <NoelSignInArt time={time} />
      {/* The windows come on one by one; the art underneath already has them lit. */}
      <Box sx={s.village}>
        <Box alt="" component="img" src={`${NOEL_ART}login-windows.svg`} sx={s.layer} />
      </Box>
      <NoelSnow />
      {leaving ? null : (
        <Box data-testid="noel-sign-in-train" onAnimationEnd={(event) => event.target === event.currentTarget && setRolling(false)} sx={{ position: "absolute", ...s.trainAt, ...s.arrive }}>
          <Box sx={s.trainArt}>
            <NoelTrainArt rolling={rolling} time={time} />
          </Box>
        </Box>
      )}
    </Box>
  );
}
