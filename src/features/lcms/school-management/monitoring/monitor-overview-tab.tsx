import Box from "@mui/material/Box";
import { useState } from "react";

import { LegendRow, NARROW, SchoolPanel, SchoolPanelRow, Segments, WIDE } from "@/features/lcms/school-management/components/school-ui";
import { MonitorAttendancePanels } from "@/features/lcms/school-management/monitoring/monitor-attendance-panels";
import { BarRows, MonitorTrendChart } from "@/features/lcms/school-management/monitoring/monitor-charts";
import { attendanceRate, change, didRate, formatCount, formatPercent, formatPercent1, goodRate, missed, percent, quality, qualityLevel, QUALITY_META, sumNow, weakRate } from "@/features/lcms/school-management/monitoring/monitor-model";
import { MonitorKpis } from "@/features/lcms/school-management/monitoring/monitor-kpis";
import { MonitorRankingPanel, MonitorVersusPanel } from "@/features/lcms/school-management/monitoring/monitor-ranking-panels";
import { ALL, MonitorTopicPanel, type TopicFocus } from "@/features/lcms/school-management/monitoring/monitor-topic-panel";
import { cutNote, type MonitorView, rankRows, TOP_ROWS } from "@/features/lcms/school-management/monitoring/monitor-view";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const m = t.monitor;
/** A school or class this many points under the mean is drawn in the warning colour. */
const FAR_BELOW = 8;

export function MonitorOverviewTab({ view }: { view: MonitorView }) {
  const [topics, setTopics] = useState<TopicFocus>({ by: "topic", topic: ALL, unitId: ALL });
  const { monitor, previous, week } = view;
  const left = sumNow(monitor.units, "left");
  const students = monitor.units.reduce((sum, unit) => sum + unit.studentCount, 0);
  // Inside a school a class bar shows that class's topics below; over all schools it opens the school.
  const pick = (id: string) => (view.school ? setTopics({ by: "topic", topic: ALL, unitId: id }) : view.selectSchool(id));

  return (
    <>
      <MonitorKpis
        items={[
          { change: change(didRate(week), didRate(previous), true), label: "Tỉ lệ làm bài", note: `${formatCount(week.done)}/${formatCount(week.assigned)} em`, value: formatPercent(didRate(week)) },
          { change: change(goodRate(week), goodRate(previous), true), label: "Điểm tốt", note: `${formatCount(week.good)} em`, value: formatPercent(goodRate(week)) },
          { change: change(weakRate(week), weakRate(previous), false), label: "Dưới 500 điểm", note: `${formatCount(week.weak)} em`, value: formatPercent(weakRate(week)) },
          { change: change(attendanceRate(week), attendanceRate(previous), true), label: "Đi học", note: `vắng ${formatCount(missed(week))} lượt`, value: formatPercent1(attendanceRate(week)) },
          { label: "Nghỉ hẳn", note: `${formatCount(left)} em từ ${view.since}`, value: formatPercent1(percent(left, students + left)) },
          { change: change(quality(week), quality(previous), true), label: "Chất lượng dạy", note: QUALITY_META[qualityLevel(quality(week))].label, value: formatCount(quality(week)) },
        ]}
      />
      <SchoolPanelRow>
        <SchoolPanel action={<LegendRow items={[[m.good, "Tốt (từ 800)"], [m.pass, "Đạt (500–799)"], [m.weak, "Dưới 500"], [m.none, "Chưa làm"]]} />} grow={WIDE} title="Tỉ lệ làm bài theo tuần">
          <MonitorTrendChart
            domain={[0, 100]}
            format={formatPercent}
            height={300}
            label="Tỉ lệ học sinh làm bài theo mức điểm qua các tuần"
            points={view.weeks.map((w, i) => {
              const parts = { good: w.good, none: w.assigned - w.done, pass: w.done - w.good - w.weak, weak: w.weak };
              const text = (count: number) => `${formatPercent(percent(count, w.assigned))} · ${formatCount(count)} em`;
              return {
                heading: `Tuần ${view.weekLabels[i]} · làm bài ${formatPercent(didRate(w))}`,
                label: view.weekLabels[i],
                texts: Object.fromEntries(Object.entries(parts).map(([key, count]) => [key, text(count)])),
                values: Object.fromEntries(Object.entries(parts).map(([key, count]) => [key, percent(count, w.assigned)])),
              };
            })}
            series={[{ color: m.good, key: "good", label: "Tốt" }, { color: m.pass, key: "pass", label: "Đạt" }, { color: m.weak, key: "weak", label: "Dưới 500" }, { color: m.none, key: "none", label: "Chưa làm" }]}
            sinceFirst
          />
        </SchoolPanel>
        <ParticipationPanel onPick={pick} view={view} />
      </SchoolPanelRow>
      <MonitorTopicPanel focus={topics} onFocus={setTopics} view={view} />
      <MonitorAttendancePanels view={view} />
      {view.school ? <MonitorVersusPanel view={view} /> : <MonitorRankingPanel view={view} />}
    </>
  );
}

function ParticipationPanel({ onPick, view }: { onPick: (id: string) => void; view: MonitorView }) {
  const [order, setOrder] = useState<"high" | "low">("low");
  const mean = didRate(view.week);
  const ranked = rankRows(view.rows, (row) => didRate(row.week), order === "low");
  const shown = ranked.slice(0, TOP_ROWS);
  return (
    <SchoolPanel action={<Segments label="Sắp xếp tỉ lệ làm bài" onChange={setOrder} options={[["low", "Thấp nhất"], ["high", "Cao nhất"]]} value={order} />} grow={NARROW} title={`Làm bài từng ${view.unitWord}`}>
      <BarRows
        mean={mean}
        nameWidth={view.school ? 64 : 138}
        rows={shown.map((row) => ({
          bars: [{ color: mean !== null && row.value < mean - FAR_BELOW ? m.weak : m.good, share: row.value }],
          id: row.id,
          name: row.name,
          onClick: () => onPick(row.id),
          tip: `${row.fullName}: ${row.week.done}/${row.week.assigned} em làm bài`,
          value: formatPercent(row.value),
        }))}
        valueWidth={44}
      />
      <Box sx={{ color: "text.secondary", ...t.type.note }}>
        {shown.length ? ["Vạch đen: trung bình " + formatPercent(mean), cutNote(shown.length, ranked.length, view.unitWord)].filter(Boolean).join(" · ") : "Tuần này chưa có bài nào đến hạn."}
      </Box>
    </SchoolPanel>
  );
}
