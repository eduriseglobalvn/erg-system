import { useId } from "react";
import Box from "@mui/material/Box";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { sparklinePaths } from "./home-activity-model";

const WIDTH = 100;
const HEIGHT = 28;

/** A small area line of the last days, plain SVG so it costs nothing to draw many of them. Decorative: the number beside it carries the value. */
export function ActivitySparkline({ values, color = t.color.primary, height = HEIGHT }: { values: readonly number[]; color?: string; height?: number }) {
  const gradient = useId();
  const paths = sparklinePaths(values, WIDTH, HEIGHT);
  if (!paths) return null;
  return (
    <Box aria-hidden component="svg" preserveAspectRatio="none" sx={{ color, display: "block", height, width: "100%" }} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
      <defs>
        <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity={0.32} />
          <stop offset="100%" stopColor="currentColor" stopOpacity={0.02} />
        </linearGradient>
      </defs>
      <path d={paths.area} fill={`url(#${gradient})`} />
      <path d={paths.line} fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
    </Box>
  );
}
