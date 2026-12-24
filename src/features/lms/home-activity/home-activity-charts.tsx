import { Area, AreaChart, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";

import {
  ErgChartContainer,
  ErgChartLegend,
  ErgChartLegendContent,
  ErgChartTooltip,
  ErgChartTooltipContent,
  type ErgChartConfig,
} from "@/components/erg-mui/charts/erg-chart";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import type { ActivityDayRow, HomeActivityHour } from "./home-activity-model";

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

/** Top-to-bottom fade under an area line, one gradient per series key. */
function Fade({ id, series }: { id: string; series: string }) {
  return (
    <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
      <stop offset="5%" stopColor={`var(--color-${series})`} stopOpacity={0.5} />
      <stop offset="95%" stopColor={`var(--color-${series})`} stopOpacity={0.06} />
    </linearGradient>
  );
}

/** Hand-ins per day, "Luyện tập" stacked under "Kiểm tra". */
export function SubmissionsChart({ rows, summary }: { rows: ActivityDayRow[]; summary: string }) {
  return (
    <ErgChartContainer aria-label={summary} config={submissionsConfig} sx={chartSx}>
      <AreaChart data={rows} margin={margin}>
        <defs>
          <Fade id="home-activity-practice" series="practice" />
          <Fade id="home-activity-test" series="test" />
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis axisLine={false} dataKey="label" interval="preserveStartEnd" minTickGap={28} tickLine={false} />
        <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={36} />
        <ErgChartTooltip content={<ErgChartTooltipContent />} />
        <Area dataKey="practice" fill="url(#home-activity-practice)" isAnimationActive={false} name="practice" stackId="handIns" stroke="var(--color-practice)" strokeWidth={2} type="monotone" />
        <Area dataKey="test" fill="url(#home-activity-test)" isAnimationActive={false} name="test" stackId="handIns" stroke="var(--color-test)" strokeWidth={2} type="monotone" />
        <ErgChartLegend content={<ErgChartLegendContent />} />
      </AreaChart>
    </ErgChartContainer>
  );
}

/** Today's hand-ins per hour against the average of the same hour over the 7 days before. */
export function HoursChart({ hours, summary }: { hours: HomeActivityHour[]; summary: string }) {
  const rows = hours.map((hour) => ({ ...hour, label: `${hour.hour}h` }));
  return (
    <ErgChartContainer aria-label={summary} config={hoursConfig} sx={chartSx}>
      <ComposedChart data={rows} margin={margin}>
        <defs><Fade id="home-activity-today" series="today" /></defs>
        <CartesianGrid vertical={false} />
        <XAxis axisLine={false} dataKey="label" interval={2} tickLine={false} />
        <YAxis axisLine={false} tickLine={false} width={36} />
        <ErgChartTooltip content={<ErgChartTooltipContent />} />
        <Area dataKey="today" fill="url(#home-activity-today)" isAnimationActive={false} name="today" stroke="var(--color-today)" strokeWidth={2} type="monotone" />
        <Line dataKey="average" dot={false} isAnimationActive={false} name="average" stroke="var(--color-average)" strokeDasharray="4 3" strokeWidth={2} type="monotone" />
        <ErgChartLegend content={<ErgChartLegendContent />} />
      </ComposedChart>
    </ErgChartContainer>
  );
}

/** Average score per day on the 10-point scale; days without a graded hand-in are bridged. */
export function ScoreChart({ rows, summary }: { rows: ActivityDayRow[]; summary: string }) {
  return (
    <ErgChartContainer aria-label={summary} config={scoreConfig} sx={chartSx}>
      <AreaChart data={rows} margin={margin}>
        <defs><Fade id="home-activity-score" series="score" /></defs>
        <CartesianGrid vertical={false} />
        <XAxis axisLine={false} dataKey="label" interval="preserveStartEnd" minTickGap={28} tickLine={false} />
        <YAxis axisLine={false} domain={[0, 10]} tickCount={6} tickLine={false} width={36} />
        <ErgChartTooltip content={<ErgChartTooltipContent />} />
        <Area connectNulls dataKey="score" fill="url(#home-activity-score)" isAnimationActive={false} name="score" stroke="var(--color-score)" strokeWidth={2} type="monotone" />
      </AreaChart>
    </ErgChartContainer>
  );
}
