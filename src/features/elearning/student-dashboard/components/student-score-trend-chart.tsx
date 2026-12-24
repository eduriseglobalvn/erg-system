import Box from "@mui/material/Box";
import { Area, AreaChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";

import { ErgChartContainer, ErgChartTooltip, type ErgChartConfig } from "@/components/erg-mui/charts/erg-chart";
import type { ScorePoint, ScoreTrend } from "@/features/elearning/student-dashboard/utils/score-trend";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

// Loaded lazily (student-score-trend.tsx): recharts stays out of the student portal's first chunk.

const config = { ten: { label: "Điểm", color: t.color.primary } } satisfies ErgChartConfig;
const TICKS = [0, 2, 4, 6, 8, 10];

function ScoreTip({ active, payload }: { active?: boolean; payload?: { payload: ScorePoint }[] }) {
  const point = active ? payload?.[0]?.payload : undefined;
  if (!point) return null;
  return (
    <Box sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1, boxShadow: t.shadow.float, maxWidth: 260, px: 1.5, py: 1 }}>
      <Box sx={{ typography: "subtitle2" }}>{point.title}</Box>
      <Box sx={{ color: "text.secondary", typography: "caption" }}>{[`Nộp ${point.when}`, point.correct].filter(Boolean).join(" · ")}</Box>
      <Box sx={{ fontVariantNumeric: "tabular-nums", mt: 0.5, typography: "subtitle1" }}>{`${point.score}/10 điểm`}</Box>
    </Box>
  );
}

/** One point per scored hand-in, oldest on the left; the dashed line is the average. */
export function ScoreTrendChart({ height, summary, trend }: { height: number; summary: string; trend: ScoreTrend }) {
  // Points are placed by hand-in order, not by date: several hand-ins on one day must not pile onto one x.
  const rows = trend.points.map((point, index) => ({ ...point, index }));
  // The average label sits at the left, on the side of its line the first points leave free
  // (for a horizontal line recharts draws "insideBottom" above it and "insideTop" below it).
  const labelPosition = rows[0].ten < trend.average ? "insideBottomLeft" : "insideTopLeft";
  return (
    <ErgChartContainer
      aria-label={summary}
      config={config}
      sx={{ height, minHeight: 0, "& .recharts-reference-line text": { fill: t.color.textMuted, fontFamily: "inherit", fontSize: (theme) => theme.typography.caption.fontSize } }}
    >
      <AreaChart data={rows} margin={{ left: 0, right: 12, top: 12 }}>
        <defs>
          <linearGradient id="student-score-trend" x1="0" x2="0" y1="0" y2="1">
            <stop offset="5%" stopColor="var(--color-ten)" stopOpacity={0.28} />
            <stop offset="95%" stopColor="var(--color-ten)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis axisLine={false} dataKey="index" interval="preserveStartEnd" minTickGap={36} padding={{ left: 16, right: 16 }} tickFormatter={(index: number) => rows[index]?.day ?? ""} tickLine={false} />
        <YAxis axisLine={false} domain={[0, 10]} tickLine={false} ticks={TICKS} width={28} />
        <ReferenceLine label={{ position: labelPosition, value: `Trung bình ${trend.averageLabel}` }} stroke={t.color.textMuted} strokeDasharray="4 4" y={trend.average} />
        <ErgChartTooltip content={<ScoreTip />} />
        <Area
          activeDot={{ r: 6, stroke: t.color.surface, strokeWidth: 2 }}
          dataKey="ten"
          dot={{ fill: "var(--color-ten)", fillOpacity: 1, r: 4, stroke: t.color.surface, strokeWidth: 2 }}
          fill="url(#student-score-trend)"
          isAnimationActive={false}
          stroke="var(--color-ten)"
          strokeWidth={2}
          type="monotone"
        />
      </AreaChart>
    </ErgChartContainer>
  );
}
