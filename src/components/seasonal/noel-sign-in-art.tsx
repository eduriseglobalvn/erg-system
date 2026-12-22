import Box from "@mui/material/Box";

import type { NoelTime } from "@/domain/seasonal/noel-season";
import { NOEL_ART } from "@/themes/erg-seasonal-noel";
import { noelLoginSx as s } from "@/themes/erg-seasonal-noel-login";

/** The still part of the sign-in picture, painted by the sign-in page and again by the hand-over so nothing jumps. */
export function NoelSignInArt({ time }: { time: NoelTime }) {
  const evening = time === "evening";
  return (
    <>
      {evening ? null : <Box alt="" component="img" decoding="sync" src={`${NOEL_ART}login-clouds.svg`} sx={s.clouds} />}
      <Box sx={s.village}>
        <Box alt="" component="img" decoding="sync" src={`${NOEL_ART}login-${time}.svg`} sx={s.layer} />
        {evening ? <Box alt="" component="img" decoding="sync" src={`${NOEL_ART}login-glow.svg`} sx={{ ...s.layer, ...s.glow }} /> : null}
      </Box>
      <Box sx={s.rail} />
    </>
  );
}
