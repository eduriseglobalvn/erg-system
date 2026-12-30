import Box from "@mui/material/Box";
import { useId } from "react";

import { type QualityLevel, QUALITY_META } from "@/features/lcms/school-management/monitoring/monitor-model";

/** Quality axis of the small curves: schools sit between 45 and 100, so the lower half would only flatten them. */
const FLOOR = 45;

/** A school's quality week by week as a small filled curve; it starts at the first week that has a figure. */
export function QualityTrend({ height = 30, level, values, width = 92 }: { height?: number; level: QualityLevel; values: ReadonlyArray<number | null>; width?: number | string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const shown = values.slice(Math.max(0, values.findIndex((value) => value !== null)));
  const points = shown.flatMap((value, i) => (value === null ? [] : [[(i / Math.max(1, shown.length - 1)) * 100, 100 - ((Math.max(FLOOR, value) - FLOOR) / (100 - FLOOR)) * 100] as const]));
  const { color } = QUALITY_META[level];
  if (points.length < 2) return <Box aria-hidden component="span" sx={{ display: "block", height, width }} />;
  const line = `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;
  return (
    <Box component="svg" aria-hidden preserveAspectRatio="none" sx={{ display: "block", flexShrink: 0, height, overflow: "visible", width }} viewBox="0 0 100 100">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="5%" stopColor={color} stopOpacity={0.34} /><stop offset="95%" stopColor={color} stopOpacity={0.03} /></linearGradient>
      </defs>
      <path d={`${line}L${points[points.length - 1][0]} 100L${points[0][0]} 100Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeLinejoin="round" strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </Box>
  );
}
