import Typography from "@mui/material/Typography";
import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";

import { ErgChartContainer, ErgChartTooltip, ErgChartTooltipContent, type ErgChartConfig } from "@/components/erg-mui/charts/erg-chart";
import { ergLightColor } from "@/themes/erg-color-schemes";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import type { TodayDashboard } from "../api/timekeeping-types";
import { PunchCard } from "../components/punch/punch-card";
import { hhmm, minutesToTime, timeToMinutes } from "../components/punch/punch-format";

const config = { in: { label: "Lượt vào", color: ergEnterpriseTokens.color.primary } } satisfies ErgChartConfig;

type Bucket = { time: string; in: number };

const toMinutes = (time: string) => timeToMinutes(hhmm(time));

/** The 15-minute bucket a time falls in: the chart's axis only has these. */
export const bucketOf = (time: string) => minutesToTime(Math.floor(toMinutes(time) / 15) * 15);

/** Buckets left free on either side of the punches. */
const PADDING = 2 * 15;

/** The backend sends only the 15-minute buckets that have punches: fill the gaps with 0 from half an hour before the first of them (or `include`) to half an hour after the last. */
export function denseBuckets(buckets: readonly Bucket[], include?: string): Bucket[] {
  const counts = new Map(buckets.map((bucket) => [bucket.time, bucket.in]));
  const times = buckets.map((bucket) => toMinutes(bucket.time));
  if (include) times.push(toMinutes(bucketOf(include)));
  if (times.length === 0) return [];
  const start = Math.max(0, Math.min(...times) - PADDING);
  const end = Math.min(24 * 60 - 15, Math.max(...times) + PADDING);
  const out: Bucket[] = [];
  for (let minutes = start; minutes <= end; minutes += 15) out.push({ time: minutesToTime(minutes), in: counts.get(minutesToTime(minutes)) ?? 0 });
  return out;
}

/** One-line description of the chart for screen readers and as visible caption. */
export function histogramSummary(buckets: readonly Bucket[], shiftStart?: string) {
  const total = buckets.reduce((sum, bucket) => sum + bucket.in, 0);
  if (total === 0) return "Chưa có lượt chấm vào nào.";
  const peak = buckets.reduce((best, bucket) => (bucket.in > best.in ? bucket : best));
  const text = `${total} lượt chấm vào, cao điểm lúc ${peak.time} (${peak.in} lượt)`;
  if (!shiftStart) return `${text}.`;
  const late = buckets.filter((bucket) => bucket.time >= shiftStart).reduce((sum, bucket) => sum + bucket.in, 0);
  return `${text}, ${late} lượt từ ${shiftStart} trở đi.`;
}

/** "Giờ vào ca": punch-in counts per 15 minutes, with a reference line at the shift start when that day has a shift. */
export function PunchInHistogram({ buckets, shiftStart }: { buckets: NonNullable<TodayDashboard["inBuckets"]>; shiftStart?: string }) {
  const data: Bucket[] = buckets.map((bucket) => ({ time: hhmm(bucket.time), in: bucket.in ?? 0 }));
  const summary = histogramSummary(data, shiftStart);
  const chartData = denseBuckets(data, shiftStart);
  return (
    <PunchCard sx={{ p: 3 }}>
      <Typography component="h2" variant="subtitle1">Giờ vào ca</Typography>
      <Typography color="text.secondary" variant="caption">{summary}</Typography>
      {data.length === 0 ? null : (
        <ErgChartContainer aria-label={`Giờ vào ca theo mốc 15 phút. ${summary}`} config={config} sx={{ height: 240, mt: 1, "& .recharts-reference-line text": { fontSize: (theme) => theme.typography.caption.fontSize } }}>
          <BarChart barCategoryGap={2} data={chartData} margin={{ left: 0, right: 8, top: 16 }}>
            <CartesianGrid vertical={false} />
            <XAxis axisLine={false} dataKey="time" interval="preserveStartEnd" minTickGap={16} tickLine={false} />
            <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={32} />
            <ErgChartTooltip content={<ErgChartTooltipContent hideIndicator labelFormatter={(time) => `${String(time)} – ${minutesToTime(toMinutes(String(time)) + 15)}`} />} cursor={false} />
            <Bar dataKey="in" fill="var(--color-in)" maxBarSize={20} name="Lượt vào" radius={[4, 4, 0, 0]} />
            {shiftStart ? (
              <ReferenceLine
                label={{ fill: ergLightColor.textSecondary, position: "top", value: `${shiftStart} vào ca` }}
                stroke={ergLightColor.textSecondary}
                strokeDasharray="4 3"
                // The shift starts where its bucket starts, not in the middle of the column.
                position="start"
                x={bucketOf(shiftStart)}
              />
            ) : null}
          </BarChart>
        </ErgChartContainer>
      )}
    </PunchCard>
  );
}
