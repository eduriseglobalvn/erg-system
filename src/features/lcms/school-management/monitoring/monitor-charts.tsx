import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useId } from "react";
import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";

import { ErgChartContainer, ErgChartTooltip } from "@/components/erg-mui/charts/erg-chart";
import { NO_DATA } from "@/features/lcms/school-management/monitoring/monitor-model";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type ChartSeries = {
  color: string;
  /** "line" draws a comparison without a fill. */
  /** Only for a line: a fixed level to compare with. */
  dashed?: boolean;
  kind?: "area" | "line";
  key: string;
  label: string;
};
/** `values` positions the marks, `texts` is what the tooltip says. */
export type ChartPoint = { heading?: string; label: string; texts: Record<string, string>; values: Record<string, number | null> };

const FADE = { solid: [0.7, 0.12], soft: [0.34, 0.03] } as const;

/** Area chart in the shadcn manner: soft curve, fading fill, white tooltip. Bands stack from the bottom in series order. */
export function MonitorAreaChart({ domain, format, height, label, points, series, stacked = false }: {
  domain: [number, number];
  format: (value: number) => string;
  height: number;
  label: string;
  points: ReadonlyArray<ChartPoint>;
  series: ReadonlyArray<ChartSeries>;
  stacked?: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [top, bottom] = stacked ? FADE.solid : FADE.soft;
  const ticks = [0, 1, 2, 3, 4].map((i) => domain[0] + ((domain[1] - domain[0]) * i) / 4);
  const config = Object.fromEntries(series.map((item) => [item.key, { color: item.color, label: item.label }]));
  const rows = points.map((point) => ({ ...point.values, label: point.label, point }));

  return (
    // The chart fills the card when a taller one stands beside it; `height` is what it needs at least.
    <Box sx={{ flex: "1 1 auto", minHeight: height, position: "relative" }}>
      <ErgChartContainer aria-label={label} config={config} sx={{ inset: 0, minHeight: 0, position: "absolute", "& .recharts-cartesian-axis-tick-value": { fontSize: t.type.note.fontSize } }}>
        <ComposedChart data={rows} margin={{ bottom: 0, left: 0, right: 12, top: 8 }}>
          <defs>
            {series.map((item) => (
              <linearGradient id={`${id}-${item.key}`} key={item.key} x1="0" x2="0" y1="0" y2="1">
                <stop offset="5%" stopColor={`var(--color-${item.key})`} stopOpacity={top} />
                <stop offset="95%" stopColor={`var(--color-${item.key})`} stopOpacity={bottom} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis axisLine={false} dataKey="label" interval="preserveStartEnd" minTickGap={16} tickLine={false} tickMargin={8} />
          <YAxis allowDataOverflow axisLine={false} domain={domain} interval={0} tickFormatter={format} tickLine={false} ticks={ticks} width={44} />
          <ErgChartTooltip
            content={({ active, payload }) => {
              const point = (payload?.[0]?.payload as { point?: ChartPoint } | undefined)?.point;
              return active && point ? <PointCard point={point} series={stacked ? [...series].reverse() : series} /> : null;
            }}
          />
          {series.map((item) => item.kind === "line"
            ? <Line dataKey={item.key} dot={false} isAnimationActive={false} key={item.key} stroke={`var(--color-${item.key})`} strokeDasharray={item.dashed ? "4 4" : undefined} strokeWidth={item.dashed ? 1.5 : 2} type="monotone" />
            : <Area dataKey={item.key} fill={`url(#${id}-${item.key})`} fillOpacity={1} isAnimationActive={false} key={item.key} stackId={stacked ? "all" : undefined} stroke={`var(--color-${item.key})`} strokeWidth={2} type="monotone" />)}
        </ComposedChart>
      </ErgChartContainer>
    </Box>
  );
}

function PointCard({ point, series }: { point: ChartPoint; series: ReadonlyArray<ChartSeries> }) {
  return (
    <Box sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.control}px`, boxShadow: t.shadow.md, display: "grid", gap: 0.5, minWidth: 140, px: 1.5, py: 1, ...t.type.note }}>
      <Box sx={{ fontWeight: "fontWeightMedium" }}>{point.heading ?? point.label}</Box>
      {series.map((item) => (
        <Box key={item.key} sx={{ alignItems: "center", display: "flex", gap: 0.75 }}>
          <Box aria-hidden sx={{ bgcolor: item.color, borderRadius: "2px", height: 8, width: 8 }} />
          <Box component="span" sx={{ color: "text.secondary", flex: 1, whiteSpace: "nowrap" }}>{item.label}</Box>
          <Box component="span" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: "fontWeightMedium", ml: 1.5, whiteSpace: "nowrap" }}>{point.texts[item.key] ?? NO_DATA}</Box>
        </Box>
      ))}
    </Box>
  );
}

export type Bar = { color: string; share: number };
export type BarRow = { bars: ReadonlyArray<Bar>; id: string; name: string; onClick?: () => void; tip: string; value: string };

const cap = (share: number) => `${Math.max(0, Math.min(100, share))}%`;

/** One line per school or class: name, bar, figure. `mean` draws a mark across every bar. */
export function BarRows({ mean, nameWidth, rows, valueWidth }: { mean?: number | null; nameWidth: number; rows: ReadonlyArray<BarRow>; valueWidth: number }) {
  return (
    <Box sx={{ display: "flex", flex: 1, flexDirection: "column", gap: 0.5, justifyContent: "flex-start" }}>
      {rows.map((row) => (
        <ButtonBase
          aria-label={row.tip}
          disabled={!row.onClick}
          key={row.id}
          onClick={row.onClick}
          title={row.tip}
          sx={{
            borderRadius: `${t.radius.xs}px`,
            display: "grid",
            gap: 1.25,
            gridTemplateColumns: `${nameWidth}px minmax(0, 1fr) ${valueWidth}px`,
            minHeight: { xs: 36, sm: 29 },
            textAlign: "left",
            ...t.type.small,
            "&:hover": { bgcolor: "action.hover" },
            "&:focus-visible": { boxShadow: t.shadow.focus },
          }}
        >
          <Typography component="span" noWrap sx={{ ...t.type.small, fontWeight: "fontWeightMedium" }}>{row.name}</Typography>
          <Box component="span" sx={{ display: "flex", gap: "2px", height: 14, position: "relative" }}>
            {row.bars.filter((bar) => bar.share > 0).map((bar, i, shown) => (
              <Box component="span" key={i} sx={{ bgcolor: bar.color, borderRadius: i === shown.length - 1 ? "0 4px 4px 0" : 0, width: cap(bar.share) }} />
            ))}
            {mean == null ? null : <Box component="span" sx={{ bgcolor: t.monitor.mean, bottom: -4, left: cap(mean), position: "absolute", top: -4, width: 2 }} />}
          </Box>
          <Box component="span" sx={{ fontVariantNumeric: "tabular-nums", textAlign: "right", whiteSpace: "nowrap", ...t.type.smallStrong }}>{row.value}</Box>
        </ButtonBase>
      ))}
    </Box>
  );
}

export type Column = { faded?: boolean; id: string; name: string; onClick?: () => void; pressed?: boolean; tip: string; tone?: string; value: string } & (
  | { bars: ReadonlyArray<Bar>; stack?: undefined }
  | { bars?: undefined; stack: ReadonlyArray<Bar> }
);

/** Columns per school or class: `stack` piles its parts up from the bottom, `bars` puts them side by side. */
export function ColumnChart({ axis, columns, height = 260, label }: { axis: ReadonlyArray<string>; columns: ReadonlyArray<Column>; height?: number; label: string }) {
  return (
    <Box aria-label={label} role="group" sx={{ overflowX: "auto" }}>
      <Box sx={{ minWidth: columns.length > 4 ? 560 : 0, pl: 5.5, pt: 1.25 }}>
        <Box sx={{ height, position: "relative" }}>
          {axis.map((text, i) => (
            <Box aria-hidden key={text} sx={{ borderTop: 1, borderColor: t.color.divider, left: 0, position: "absolute", right: 0, top: `${100 - (i / (axis.length - 1)) * 100}%` }}>
              <Box component="span" sx={{ color: "text.secondary", position: "absolute", right: "calc(100% + 8px)", top: -9, ...t.type.note }}>{text}</Box>
            </Box>
          ))}
          <Box sx={{ display: "flex", gap: 1.25, inset: 0, position: "absolute" }}>
            {columns.map((column) => (
              <ButtonBase
                aria-label={column.tip}
                aria-pressed={column.pressed}
                disabled={!column.onClick}
                key={column.id}
                onClick={column.onClick}
                title={column.tip}
                sx={{
                  alignItems: column.stack ? "center" : "flex-end",
                  borderRadius: `${t.radius.xs}px`,
                  flex: "1 1 0",
                  flexDirection: column.stack ? "column-reverse" : "row",
                  gap: column.stack ? "2px" : "3px",
                  height: "100%",
                  justifyContent: column.stack ? "flex-start" : "center",
                  minWidth: 0,
                  opacity: column.faded ? 0.35 : 1,
                  "&:focus-visible": { boxShadow: t.shadow.focus },
                }}
              >
                {(column.stack ?? column.bars).map((bar, i, all) => (
                  <Box
                    component="span"
                    key={i}
                    sx={{
                      bgcolor: bar.color,
                      borderRadius: !column.stack || i === all.length - 1 ? "5px 5px 0 0" : 0,
                      flexShrink: column.stack ? 1 : 0,
                      height: cap(bar.share),
                      maxWidth: column.stack ? 46 : 22,
                      width: column.stack ? "100%" : "40%",
                    }}
                  />
                ))}
              </ButtonBase>
            ))}
          </Box>
        </Box>
        <Box sx={{ display: "flex", gap: 1.25, pt: 1 }}>
          {columns.map((column) => (
            <Box key={column.id} sx={{ flex: "1 1 0", minWidth: 0, opacity: column.faded ? 0.35 : 1, textAlign: "center", ...t.type.note }}>
              <Box sx={{ ...t.type.smallStrong, color: column.tone ?? "primary.dark" }}>{column.value}</Box>
              <Box sx={{ color: "text.secondary", overflowWrap: "anywhere" }}>{column.name}</Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
