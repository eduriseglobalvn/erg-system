import Box from "@mui/material/Box";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { sparkBars } from "./home-activity-model";

const WIDTH = 100;
const HEIGHT = 28;

/** Small columns of the last days with today in full colour, plain SVG so it costs nothing to draw many of them. Decorative: the number beside it carries the value. */
export function ActivitySparkline({ values, color = t.color.primary, height = HEIGHT }: { values: readonly number[]; color?: string; height?: number }) {
  if (values.length < 2) return null;
  return (
    <Box aria-hidden component="svg" preserveAspectRatio="none" sx={{ color, display: "block", height, width: "100%" }} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
      {sparkBars(values, WIDTH, HEIGHT).map((bar, index) => <rect fill="currentColor" fillOpacity={index === values.length - 1 ? 1 : 0.45} key={bar.x} {...bar} />)}
    </Box>
  );
}
