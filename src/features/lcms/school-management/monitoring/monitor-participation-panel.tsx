import Box from "@mui/material/Box";
import { useState } from "react";

import { HALF, LegendRow, SchoolPager, SchoolPanel, Segments } from "@/features/lcms/school-management/components/school-ui";
import { usePage } from "@/features/lcms/school-management/components/use-page";
import { BarRows, type ChartSeries, MonitorTrendChart } from "@/features/lcms/school-management/monitoring/monitor-charts";
import { didRate, formatCount, formatPercent, percent } from "@/features/lcms/school-management/monitoring/monitor-model";
import { type MonitorView, rankRows } from "@/features/lcms/school-management/monitoring/monitor-view";
import type { MonitorWeek } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const m = t.monitor;
const PAGE_SIZE = 10;
const LEVELS = [
  { color: m.good, count: (w: MonitorWeek) => w.good, key: "good", label: "Tốt" },
  { color: m.pass, count: (w: MonitorWeek) => w.done - w.good - w.weak, key: "pass", label: "Đạt" },
  { color: m.weak, count: (w: MonitorWeek) => w.weak, key: "weak", label: "Dưới 500" },
  { color: m.none, count: (w: MonitorWeek) => w.assigned - w.done, key: "none", label: "Chưa làm" },
] as const;
const SERIES: ChartSeries[] = LEVELS.map(({ color, key, label }) => ({ color, key, label }));

/** Who does the work and how well: week by week, or this week school by school (class by class inside a school). */
export function MonitorParticipationPanel({ onPick, view }: { onPick: (id: string) => void; view: MonitorView }) {
  const [by, setBy] = useState<"unit" | "week">("week");
  const [order, setOrder] = useState<"high" | "low">("low");
  return (
    <SchoolPanel action={<LegendRow items={[[m.good, "Tốt (từ 800)"], [m.pass, "Đạt (500–799)"], [m.weak, "Dưới 500"], [m.none, "Chưa làm"]]} />} grow={HALF} title="Tỉ lệ làm bài">
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.25 }}>
        <Segments label="Xem tỉ lệ làm bài" onChange={setBy} options={[["week", "Theo tuần"], ["unit", `Theo ${view.unitWord}`]]} value={by} />
        {by === "unit" ? <Segments label="Sắp xếp tỉ lệ làm bài" onChange={setOrder} options={[["low", "Thấp nhất"], ["high", "Cao nhất"]]} value={order} /> : null}
      </Box>
      {by === "week" ? <WeekColumns view={view} /> : <UnitBars lowestFirst={order === "low"} onPick={onPick} view={view} />}
    </SchoolPanel>
  );
}

function WeekColumns({ view }: { view: MonitorView }) {
  return (
    <MonitorTrendChart
      domain={[0, 100]}
      format={formatPercent}
      height={260}
      label="Tỉ lệ học sinh làm bài theo mức điểm qua các tuần"
      points={view.weeks.map((w, i) => ({
        heading: `Tuần ${view.weekLabels[i]} · làm bài ${formatPercent(didRate(w))}`,
        label: view.weekLabels[i],
        texts: Object.fromEntries(LEVELS.map(({ count, key }) => [key, `${formatPercent(percent(count(w), w.assigned))} · ${formatCount(count(w))} em`])),
        values: Object.fromEntries(LEVELS.map(({ count, key }) => [key, percent(count(w), w.assigned)])),
      }))}
      series={SERIES}
      sinceFirst
    />
  );
}

function UnitBars({ lowestFirst, onPick, view }: { lowestFirst: boolean; onPick: (id: string) => void; view: MonitorView }) {
  const mean = didRate(view.week);
  const ranked = rankRows(view.rows, (row) => didRate(row.week), lowestFirst);
  const page = usePage(ranked, PAGE_SIZE, `${view.school?.id}|${lowestFirst}`);
  if (!ranked.length) return <Box sx={{ color: "text.secondary", typography: "body2" }}>Tuần này chưa có bài nào đến hạn.</Box>;
  return (
    <>
      <BarRows
        mean={mean}
        nameWidth={view.school ? 64 : "clamp(104px, 14vw, 170px)"}
        rows={page.items.map(({ fullName, id, name, value, week }) => ({
          bars: LEVELS.map(({ color, count }) => ({ color, share: percent(count(week), week.assigned) ?? 0 })),
          id,
          name,
          onClick: () => onPick(id),
          tip: `${fullName}: ${week.done}/${week.assigned} em làm bài, ${LEVELS.map(({ count, label }) => `${label.toLowerCase()} ${formatCount(count(week))}`).join(", ")}`,
          value: formatPercent(value),
        }))}
        valueWidth={44}
      />
      <Box sx={{ color: "text.secondary", ...t.type.note }}>Tuần {view.weekLabels.at(-1)} · Vạch đen: trung bình {formatPercent(mean)}</Box>
      <SchoolPager page={page} />
    </>
  );
}
