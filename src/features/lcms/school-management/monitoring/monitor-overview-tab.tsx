import { useState } from "react";

import { SchoolPanelRow } from "@/features/lcms/school-management/components/school-ui";
import { MonitorAttendancePanels } from "@/features/lcms/school-management/monitoring/monitor-attendance-panels";
import { attendanceRate, change, didRate, formatCount, formatPercent, formatPercent1, goodRate, missed, percent, quality, qualityLevel, qualityTrend, QUALITY_META, sumNow, weakRate } from "@/features/lcms/school-management/monitoring/monitor-model";
import { MonitorKpis } from "@/features/lcms/school-management/monitoring/monitor-kpis";
import { MonitorParticipationPanel } from "@/features/lcms/school-management/monitoring/monitor-participation-panel";
import { MonitorRankingPanel, MonitorVersusPanel } from "@/features/lcms/school-management/monitoring/monitor-ranking-panels";
import { ALL, MonitorTopicPanel, type TopicFocus } from "@/features/lcms/school-management/monitoring/monitor-topic-panel";
import type { MonitorView } from "@/features/lcms/school-management/monitoring/monitor-view";

export function MonitorOverviewTab({ view }: { view: MonitorView }) {
  const [topics, setTopics] = useState<TopicFocus>({ by: "topic", topic: ALL, unitId: ALL });
  const { monitor, previous, week } = view;
  const left = sumNow(monitor.units, "left");
  const students = monitor.units.reduce((sum, unit) => sum + unit.studentCount, 0);
  // Inside a school a class bar shows that class's topics beside it; over all schools it opens the school.
  const pick = (id: string) => (view.school ? setTopics({ by: "topic", topic: ALL, unitId: id }) : view.selectSchool(id));

  return (
    <>
      <MonitorKpis
        items={[
          { change: change(didRate(week), didRate(previous), true), label: "Tỉ lệ làm bài", note: `${formatCount(week.done)}/${formatCount(week.assigned)} em có nộp`, value: formatPercent(didRate(week)) },
          { change: change(goodRate(week), goodRate(previous), true), label: "Điểm tốt", note: `${formatCount(week.good)} em`, value: formatPercent(goodRate(week)) },
          { change: change(weakRate(week), weakRate(previous), false), label: "Dưới 500 điểm", note: `${formatCount(week.weak)} em`, value: formatPercent(weakRate(week)) },
          { change: change(attendanceRate(week), attendanceRate(previous), true), label: "Đi học", note: `vắng ${formatCount(missed(week))} lượt`, value: formatPercent1(attendanceRate(week)) },
          { label: "Nghỉ hẳn", note: `${formatCount(left)} em từ ${view.since}`, value: formatPercent1(percent(left, students + left)) },
          { change: change(quality(week), qualityTrend([previous, week])[0], true), label: "Chất lượng dạy", note: QUALITY_META[qualityLevel(quality(week))].label, value: formatCount(quality(week)) },
        ]}
      />
      <SchoolPanelRow>
        <MonitorParticipationPanel onPick={pick} view={view} />
        <MonitorTopicPanel focus={topics} onFocus={setTopics} view={view} />
      </SchoolPanelRow>
      <MonitorAttendancePanels view={view} />
      {view.school ? <MonitorVersusPanel view={view} /> : <MonitorRankingPanel view={view} />}
    </>
  );
}
