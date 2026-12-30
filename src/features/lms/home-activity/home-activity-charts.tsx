import { Bar, BarChart, BarStack, CartesianGrid, ComposedChart, Line, LineChart, XAxis, YAxis } from "recharts";

import {
  ErgChartContainer,
  ErgChartLegend,
  ErgChartLegendContent,
  ErgChartTooltip,
  ErgChartTooltipContent,
  type ErgChartConfig,
} from "@/components/erg-mui/charts/erg-chart";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ActivityDayRow, ActivityHourRow } from "./home-activity-model";

// Loaded lazily (home-activity-panels.tsx): recharts stays out of the home page's first chunk.

const submissionsConfig = {
  practice: { label: "Luyện tập", color: t.color.primary },
  test: { label: "Kiểm tra", color: t.color.warning },
} satisfies ErgChartConfig;
const hoursConfig = {
  today: { label: "Hôm nay", color: t.color.primary },
  average: { label: "TB 7 ngày trước", color: t.color.textMuted },
} satisfies ErgChartConfig;
const scoreConfig = { score: { label: "Điểm TB", color: t.color.success } } satisfies ErgChartConfig;

const margin = { left: 0, right: 8, top: 8 };
const chartSx = { height: 260, minHeight: 0 };

const BAR_MAX = 72;
const BAR_RADIUS = 4;
/** From here on a dot per day would run into the next. */
const MANY_DAYS = 31;
const barCursor = { fill: t.color.divider };

/** Hand-ins per day, "Kiểm tra" on top of "Luyện tập": the column is the day's total, each part its own number. */
export function SubmissionsChart({ rows, summary }: { rows: ActivityDayRow[]; summary: string }) {
  return (
    <ErgChartContainer aria-label={summary} config={submissionsConfig} sx={chartSx}>
      <BarChart barCategoryGap="20%" data={rows} margin={margin}>
        <CartesianGrid vertical={false} />
        <XAxis axisLine={false} dataKey="label" interval="preserveStartEnd" minTickGap={28} tickLine={false} />
        <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={36} />
        <ErgChartTooltip cursor={barCursor} content={<ErgChartTooltipContent />} />
        <BarStack radius={[BAR_RADIUS, BAR_RADIUS, 0, 0]}>
          <Bar dataKey="practice" fill="var(--color-practice)" isAnimationActive={false} maxBarSize={BAR_MAX} name="practice" />
          <Bar dataKey="test" fill="var(--color-test)" isAnimationActive={false} maxBarSize={BAR_MAX} name="test" />
        </BarStack>
        <ErgChartLegend content={<ErgChartLegendContent />} />
      </BarChart>
    </ErgChartContainer>
  );
}

/** Today's hand-ins per hour (columns, up to the current hour) against the average of that hour over the 7 days before. */
export function HoursChart({ rows, summary }: { rows: ActivityHourRow[]; summary: string }) {
  return (
    <ErgChartContainer aria-label={summary} config={hoursConfig} sx={chartSx}>
      <ComposedChart data={rows} margin={margin}>
        <CartesianGrid vertical={false} />
        <XAxis axisLine={false} dataKey="label" interval={2} tickLine={false} />
        <YAxis axisLine={false} tickLine={false} width={36} />
        <ErgChartTooltip cursor={barCursor} content={<ErgChartTooltipContent />} />
        <Bar dataKey="today" fill="var(--color-today)" isAnimationActive={false} maxBarSize={BAR_MAX} name="today" radius={[BAR_RADIUS, BAR_RADIUS, 0, 0]} />
        <Line dataKey="average" dot={false} isAnimationActive={false} name="average" stroke="var(--color-average)" strokeDasharray="4 3" strokeWidth={2} type="linear" />
        <ErgChartLegend content={<ErgChartLegendContent />} />
      </ComposedChart>
    </ErgChartContainer>
  );
}

/** Average score per day on the 10-point scale; days without a graded hand-in are bridged. */
export function ScoreChart({ rows, summary }: { rows: ActivityDayRow[]; summary: string }) {
  return (
    <ErgChartContainer aria-label={summary} config={scoreConfig} sx={chartSx}>
      <LineChart data={rows} margin={margin}>
        <CartesianGrid vertical={false} />
        <XAxis axisLine={false} dataKey="label" interval="preserveStartEnd" minTickGap={28} tickLine={false} />
        <YAxis axisLine={false} domain={[0, 10]} tickCount={6} tickLine={false} width={36} />
        <ErgChartTooltip content={<ErgChartTooltipContent />} />
        <Line connectNulls dataKey="score" dot={rows.length > MANY_DAYS ? false : { fill: "var(--color-score)", r: 3, strokeWidth: 0 }} isAnimationActive={false} name="score" stroke="var(--color-score)" strokeWidth={2} type="linear" />
      </LineChart>
    </ErgChartContainer>
  );
}
