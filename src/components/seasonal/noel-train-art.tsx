import Box from "@mui/material/Box";

import type { NoelTime } from "@/domain/seasonal/noel-season";
import { NOEL_ART } from "@/themes/erg-seasonal-noel";
import { noelArtSx as s } from "@/themes/erg-seasonal-noel-art";

// Centres and radii in train.svg units; spokes and steam are drawn here so they can move.
const WHEELS = [[21, 82, 8], [38, 82, 8], [68, 82, 8], [85, 82, 8], [125, 82, 8], [142, 82, 8], [172, 82, 8], [189, 82, 8], [228, 81, 9], [252, 79, 11], [276, 79, 11], [304, 83, 7]] as const;
const STEAM = [[294, 13, 5], [285, 7, 7], [273, 3, 9]] as const;

export function NoelTrainArt({ rolling, time }: { rolling: boolean; time: NoelTime }) {
  return (
    <Box aria-hidden component="span" sx={s.train}>
      <Box alt="" component="img" src={`${NOEL_ART}train.svg`} sx={s.fill} />
      {time === "evening" ? <Box component="span" sx={s.cone} /> : null}
      {WHEELS.map(([x, y, r]) => <Box component="span" key={x} sx={s.wheel(x, y, r, rolling)} />)}
      {STEAM.map(([x, y, r], i) => <Box component="span" key={x} sx={s.steam(x, y, r, i)} />)}
    </Box>
  );
}
