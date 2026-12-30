import { lazy, Suspense, useState, type ReactNode } from "react";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { useHomeActivity, useHomeActivityRealtime } from "./home-activity-api";
import {
  ACTIVITY_RANGES,
  activityDayRows,
  activityHourRows,
  averageScore,
  hasSubmissions,
  vietnamHour,
  type ActivityKpi,
  type ActivityRange,
  type ActivityTrend,
  type HomeActivityDay,
  type HomeActivityHour,
} from "./home-activity-model";
import { ActivitySparkline } from "./home-activity-sparkline";

// recharts loads only when a chart is on screen.
const SubmissionsChart = lazy(() => import("./home-activity-charts").then((module) => ({ default: module.SubmissionsChart })));
const HoursChart = lazy(() => import("./home-activity-charts").then((module) => ({ default: module.HoursChart })));
const ScoreChart = lazy(() => import("./home-activity-charts").then((module) => ({ default: module.ScoreChart })));

const CHART_HEIGHT = 260;
const panelSx = { bgcolor: "background.paper", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, minWidth: 0, p: 2.5 } as const;
const chartSkeleton = <Skeleton height={CHART_HEIGHT} variant="rounded" />;
const count = (value: number) => value.toLocaleString("vi-VN");

function ChartPanel({ actions, children, empty, loading, subtitle, title }: {
  actions?: ReactNode;
  children: ReactNode;
  /** Shown in place of the chart when there is nothing to draw. */
  empty?: string | null;
  loading: boolean;
  subtitle?: ReactNode;
  title: string;
}) {
  return (
    <Box component="section" aria-label={title} sx={panelSx}>
      <Box sx={{ alignItems: "flex-start", display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "space-between", mb: 2 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h2" variant="h5">{title}</Typography>
          <Typography color="text.secondary" component="p" variant="caption">{loading ? " " : subtitle}</Typography>
        </Box>
        {actions}
      </Box>
      {loading ? chartSkeleton : empty ? (
        <Box sx={{ alignItems: "center", color: "text.secondary", display: "flex", height: CHART_HEIGHT, justifyContent: "center", textAlign: "center" }}>
          <Typography color="inherit">{empty}</Typography>
        </Box>
      ) : <Suspense fallback={chartSkeleton}>{children}</Suspense>}
    </Box>
  );
}

/** 7 / 30 / 90 ngày. */
export function ActivityRangeTabs({ range, onChange }: { range: ActivityRange; onChange: (range: ActivityRange) => void }) {
  return (
    <Tabs aria-label="Khoảng thời gian" onChange={(_, next: ActivityRange) => onChange(next)} sx={{ ...ergSegmentedTabsSx, flexShrink: 0 }} value={range}>
      {ACTIVITY_RANGES.map((days) => <Tab key={days} label={`${days} ngày`} value={days} />)}
    </Tabs>
  );
}

/** Hand-ins per day, "Luyện tập" and "Kiểm tra", over the chosen range. */
export function ActivityTrendPanel({ actions, days, loading, range, title }: {
  actions?: ReactNode;
  days: HomeActivityDay[] | undefined;
  loading: boolean;
  range: ActivityRange;
  title: string;
}) {
  const rows = activityDayRows(days ?? [], range);
  const practice = rows.reduce((sum, row) => sum + row.practice, 0);
  const test = rows.reduce((sum, row) => sum + row.test, 0);
  const summary = `${count(practice + test)} bài nộp trong ${range} ngày: ${count(practice)} luyện tập, ${count(test)} kiểm tra`;
  return (
    <ChartPanel actions={actions} empty={hasSubmissions(rows) ? null : `Chưa có bài nộp trong ${range} ngày qua.`} loading={loading} subtitle={summary} title={title}>
      <SubmissionsChart rows={rows} summary={`${title}. ${summary}.`} />
    </ChartPanel>
  );
}

/** Today's hand-ins by hour against the usual day; `live` shows that the socket keeps it current. */
export function ActivityHoursPanel({ hours, live, loading }: { hours: HomeActivityHour[] | undefined; live: boolean; loading: boolean }) {
  const list = hours ?? [];
  const today = list.reduce((sum, hour) => sum + hour.today, 0);
  const usual = Math.round(list.reduce((sum, hour) => sum + hour.average, 0));
  const summary = `${count(today)} bài nộp hôm nay, trung bình 7 ngày trước ${count(usual)} bài mỗi ngày`;
  return (
    <ChartPanel
      actions={live ? (
        <Box role="status" sx={{ alignItems: "center", bgcolor: t.color.successSoft, borderRadius: `${t.radius.chip}px`, color: t.color.success, display: "inline-flex", gap: 0.75, px: 1.25, py: 0.5, typography: "caption", whiteSpace: "nowrap" }}>
          <Box aria-hidden sx={{ bgcolor: "currentColor", borderRadius: "50%", height: 8, width: 8 }} />
          Trực tiếp
        </Box>
      ) : null}
      empty={today + usual > 0 ? null : "Hôm nay chưa có bài nộp."}
      loading={loading}
      subtitle={summary}
      title="Hôm nay theo giờ"
    >
      <HoursChart rows={activityHourRows(list, vietnamHour())} summary={`Hôm nay theo giờ. ${summary}.`} />
    </ChartPanel>
  );
}

/** Average score per day on the 10-point scale. */
export function ActivityScorePanel({ days, loading, range }: { days: HomeActivityDay[] | undefined; loading: boolean; range: ActivityRange }) {
  const rows = activityDayRows(days ?? [], range);
  const average = averageScore((days ?? []).slice(-range));
  const summary = average === null ? "" : `Điểm trung bình ${range} ngày: ${average.toLocaleString("vi-VN", { minimumFractionDigits: 1 })} trên thang 10`;
  return (
    <ChartPanel empty={average === null ? `Chưa có bài được chấm trong ${range} ngày qua.` : null} loading={loading} subtitle={summary} title="Điểm trung bình theo ngày">
      <ScoreChart rows={rows} summary={`Điểm trung bình theo ngày. ${summary}.`} />
    </ChartPanel>
  );
}

const TREND_COLOR = { up: t.color.success, down: t.color.danger, flat: t.color.textMuted } as const;

/** "↑ +12% so với cùng ngày tuần trước": arrow and sign carry the direction, colour only repeats it. */
export function ActivityTrendLine({ label, trend }: { label: string; trend: ActivityTrend | null }) {
  if (!trend) return <Typography color="text.secondary" component="p" noWrap variant="caption">Chưa có số để so sánh</Typography>;
  const Icon = trend.direction === "down" ? ArrowDownwardRoundedIcon : trend.direction === "up" ? ArrowUpwardRoundedIcon : null;
  return (
    <Typography color="text.secondary" component="p" noWrap sx={{ alignItems: "center", display: "flex", gap: 0.5 }} variant="caption">
      <Box component="span" sx={{ alignItems: "center", color: TREND_COLOR[trend.direction], display: "inline-flex", fontWeight: "fontWeightBold" }}>
        {Icon ? <Icon sx={{ fontSize: "inherit" }} /> : null}{trend.text}
      </Box>
      <Box component="span" sx={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{label}</Box>
    </Typography>
  );
}

export type ActivityStripItem = { label: string; value: string; hint: ReactNode; spark?: readonly number[] };

/** The activity numbers as strip items; `extra` fills the fourth cell. */
export function activityStripItems(kpis: ActivityKpi[], extra: ActivityStripItem): ActivityStripItem[] {
  return [
    ...kpis.map((kpi) => ({ label: kpi.label, value: kpi.value ?? "—", hint: <ActivityTrendLine label={kpi.trendLabel} trend={kpi.trend} />, spark: kpi.spark })),
    extra,
  ];
}

/** Four numbers in one bordered strip, each with its week-over-week change and the last 7 days as small columns. */
export function ActivityKpiStrip({ items, loading }: { items: ActivityStripItem[]; loading: boolean }) {
  return (
    <Box component="section" aria-label="Số liệu chính" sx={{ ...panelSx, display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(4,minmax(0,1fr))" }, overflow: "hidden", p: 0 }}>
      {items.map((item, index) => (
        <Box
          key={item.label}
          sx={{
            borderLeft: { xs: index % 2 ? `1px solid ${t.color.divider}` : "none", md: index ? `1px solid ${t.color.divider}` : "none" },
            borderTop: { xs: index > 1 ? `1px solid ${t.color.divider}` : "none", md: "none" },
            display: "flex",
            flexDirection: "column",
            minWidth: 0,
            pt: 2,
          }}
        >
          <Box sx={{ px: 2.5 }}>
            <Typography color="text.secondary" noWrap variant="caption" component="p">{item.label}</Typography>
            {loading ? <Skeleton height={34} width="50%" /> : (
              <Typography sx={{ fontVariantNumeric: "tabular-nums", mt: 0.25, typography: "h1" }}>{item.value}</Typography>
            )}
            <Box sx={{ minHeight: 20, mt: 0.25 }}>{loading ? null : item.hint}</Box>
          </Box>
          <Box sx={{ mt: "auto", pb: 1.5, pt: 1, px: 2.5 }}>{!loading && item.spark ? <ActivitySparkline values={item.spark} /> : null}</Box>
        </Box>
      ))}
    </Box>
  );
}

/** Teacher home: hand-ins and average score of the classes the teacher teaches. Renders nothing when the backend has no activity data. */
export function TeacherActivityCharts() {
  const [range, setRange] = useState<ActivityRange>(30);
  const live = useHomeActivityRealtime(true);
  const activity = useHomeActivity(null, live);
  if (!activity.isPending && !activity.data) return null;
  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "minmax(0,3fr) minmax(0,2fr)" } }}>
      <ActivityTrendPanel
        actions={<ActivityRangeTabs onChange={setRange} range={range} />}
        days={activity.data?.days}
        loading={activity.isPending}
        range={range}
        title="Bài nộp các lớp tôi dạy"
      />
      <ActivityScorePanel days={activity.data?.days} loading={activity.isPending} range={range} />
    </Box>
  );
}
