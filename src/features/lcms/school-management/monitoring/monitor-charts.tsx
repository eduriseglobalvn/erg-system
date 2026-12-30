import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { Bar as ChartBar, CartesianGrid, ComposedChart, LabelList, Line, XAxis, YAxis } from "recharts";

import { ErgChartContainer, ErgChartTooltip } from "@/components/erg-mui/charts/erg-chart";
import { NO_DATA } from "@/features/lcms/school-management/monitoring/monitor-model";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type ChartSeries = {
  color: string;
  /** Only for a line: a fixed level to compare with. */
  dashed?: boolean;
  key: string;
  /** Columns unless "line". */
  kind?: "line";
  label: string;
};
/** `values` positions the marks, `texts` is what the tooltip says. A value is null when nothing was measured, which is not the same as 0. */
export type ChartPoint = { heading?: string; label: string; texts: Record<string, string>; values: Record<string, number | null> };

type LabelBox = { height?: number | string; value?: unknown; width?: number | string; x?: number | string; y?: number | string };

/** The figure inside its part of the column, left out where it would not fit. `zero`: a measured 0 is written on the axis, so it is not taken for a gap. */
function InsideLabel({ box, format, onDark, zero }: { box: LabelBox; format: (value: number) => string; onDark: boolean; zero: boolean }) {
  const [height, width, x, y] = [box.height, box.width, box.x, box.y].map(Number);
  if (zero && box.value === 0) return <text fill={t.color.textMuted} fontSize={t.type.note.fontSize} textAnchor="middle" x={x + width / 2} y={y - 6}>{format(0)}</text>;
  if (typeof box.value !== "number" || !(height >= 18) || !(width >= 34)) return null;
  return <text dominantBaseline="central" fill={onDark ? t.color.surface : t.color.text} fontSize={t.type.note.fontSize} textAnchor="middle" x={x + width / 2} y={y + height / 2}>{format(box.value)}</text>;
}

/**
 * Columns over time, stacked from the bottom in series order, with straight lines for comparisons. `sinceFirst` starts the
 * axis at the first point that has a figure, so the weeks before a school began never leave a hole.
 */
export function MonitorTrendChart({ domain, empty = "Chưa có số liệu.", format, height, label, points, series, sinceFirst = false }: {
  domain: [number, number];
  /** Said in place of a chart that would have nothing to draw. */
  empty?: string;
  format: (value: number) => string;
  height: number;
  label: string;
  points: ReadonlyArray<ChartPoint>;
  series: ReadonlyArray<ChartSeries>;
  sinceFirst?: boolean;
}) {
  const start = sinceFirst ? firstWithData(points) : 0;
  const shown = points.slice(start);
  if (shown.every((point) => Object.values(point.values).every((value) => !value))) {
    return <Box sx={{ color: "text.secondary", typography: "body2" }}>{empty}</Box>;
  }
  const ticks = [0, 1, 2, 3, 4].map((i) => domain[0] + ((domain[1] - domain[0]) * i) / 4);
  const config = Object.fromEntries(series.map((item) => [item.key, { color: item.color, label: item.label }]));
  const columns = series.filter((item) => item.kind !== "line");
  const rows = shown.map((point, index) => ({ ...point.values, index, point }));

  return (
    <>
      {/* The chart fills the card when a taller one stands beside it; `height` is what it needs at least. */}
      <Box sx={{ flex: "1 1 auto", minHeight: height, position: "relative" }}>
        <ErgChartContainer aria-label={label} config={config} sx={{ inset: 0, minHeight: 0, position: "absolute", "& .recharts-cartesian-axis-tick-value": { fontSize: t.type.note.fontSize } }}>
          <ComposedChart barCategoryGap="22%" data={rows} margin={{ bottom: 0, left: 0, right: 12, top: 8 }}>
            <CartesianGrid vertical={false} />
            {/* Placed by order, not by label: two hand-ins of one day are two points. */}
            <XAxis axisLine={false} dataKey="index" interval="preserveStartEnd" minTickGap={8} padding={columns.length ? undefined : { left: 24, right: 12 }} tickFormatter={(index: number) => shown[index]?.label ?? ""} tickLine={false} tickMargin={8} />
            <YAxis allowDataOverflow axisLine={false} domain={domain} interval={0} tickFormatter={format} tickLine={false} ticks={ticks} width={44} />
            <ErgChartTooltip
              content={({ active, payload }) => {
                const point = (payload?.[0]?.payload as { point?: ChartPoint } | undefined)?.point;
                return active && point ? <PointCard point={point} series={columns.length > 1 ? [...series].reverse() : series} /> : null;
              }}
            />
            {columns.map((item, i) => (
              <ChartBar dataKey={item.key} fill={`var(--color-${item.key})`} isAnimationActive={false} key={item.key} maxBarSize={72} minPointSize={columns.length === 1 ? 1 : 0} radius={i === columns.length - 1 ? [4, 4, 0, 0] : 0} stackId="all" stroke={t.color.surface} strokeWidth={columns.length > 1 ? 1.5 : 0}>
                <LabelList content={(box) => <InsideLabel box={box as LabelBox} format={format} onDark={item.color === t.monitor.good} zero={columns.length === 1} />} dataKey={item.key} />
              </ChartBar>
            ))}
            {series.filter((item) => item.kind === "line").map((item) => (
              <Line connectNulls dataKey={item.key} dot={item.dashed ? false : { fill: item.color, r: 3.5, strokeWidth: 0 }} isAnimationActive={false} key={item.key} stroke={`var(--color-${item.key})`} strokeDasharray={item.dashed ? "4 4" : undefined} strokeWidth={item.dashed ? 1.5 : 2} type="linear" />
            ))}
          </ComposedChart>
        </ErgChartContainer>
      </Box>
      {start > 0 ? <Box sx={{ color: "text.secondary", ...t.type.note }}>Có số liệu từ tuần {shown[0].label}</Box> : null}
    </>
  );
}

/** Index of the first point where something was measured, a real zero included; 0 when no point has a figure. */
export function firstWithData(points: ReadonlyArray<Pick<ChartPoint, "values">>): number {
  return Math.max(0, points.findIndex((point) => Object.values(point.values).some((value) => value !== null)));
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
export function BarRows({ mean, nameWidth, rows, valueWidth }: { mean?: number | null; nameWidth: number | string; rows: ReadonlyArray<BarRow>; valueWidth: number }) {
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
            gridTemplateColumns: `${typeof nameWidth === "number" ? `${nameWidth}px` : nameWidth} minmax(0, 1fr) ${valueWidth}px`,
            // A short list spreads out to fill the card when a taller one stands beside it.
            flex: "1 1 auto",
            maxHeight: 52,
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

export type Column = { bars: ReadonlyArray<Bar>; faded?: boolean; id: string; name: string; onClick?: () => void; pressed?: boolean; tip: string; tone?: string; value: string };

/** Columns side by side, a group per school or class. */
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
                  alignItems: "flex-end",
                  borderRadius: `${t.radius.xs}px`,
                  flex: "1 1 0",
                  flexDirection: "row",
                  gap: "3px",
                  height: "100%",
                  justifyContent: "center",
                  minWidth: 0,
                  opacity: column.faded ? 0.35 : 1,
                  "&:focus-visible": { boxShadow: t.shadow.focus },
                }}
              >
                {column.bars.map((bar, i) => (
                  <Box
                    component="span"
                    key={i}
                    sx={{
                      bgcolor: bar.color,
                      borderRadius: "4px 4px 0 0",
                      flexShrink: 0,
                      height: cap(bar.share),
                      maxWidth: 22,
                      width: "40%",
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
