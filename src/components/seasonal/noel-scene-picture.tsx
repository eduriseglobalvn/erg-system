import Box from "@mui/material/Box";

import type { NoelTime } from "@/domain/seasonal/noel-season";
import { NOEL_ART } from "@/themes/erg-seasonal-noel";
import { noelTrainSx as s } from "@/themes/erg-seasonal-noel-train";

// Evening sky sparkles, in percent of the picture.
const STARS = [[8, 30], [43, 11], [58, 6], [73, 18]] as const;

export const noelSceneSrc = (time: NoelTime) => `${NOEL_ART}train-scene${time === "evening" ? "-evening" : ""}.svg`;

/** The station-line picture (1120 x 360) with its evening lamplight and sparkles. */
export function NoelScenePicture({ time }: { time: NoelTime }) {
  return (
    <>
      <Box alt="" component="img" height={360} src={noelSceneSrc(time)} sx={s.art} width={1120} />
      {time === "evening" ? (
        <>
          <Box alt="" component="img" src={`${NOEL_ART}train-glow.svg`} sx={s.glow} />
          {STARS.map(([x, y], i) => <Box aria-hidden key={x} sx={s.star(x, y, i)} />)}
        </>
      ) : null}
    </>
  );
}
