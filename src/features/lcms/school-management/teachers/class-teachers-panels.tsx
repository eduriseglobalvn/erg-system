import Box from "@mui/material/Box";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { LegendRow, NARROW, SchoolPager, SchoolPanel, SchoolPanelRow, WIDE } from "@/features/lcms/school-management/components/school-ui";
import { usePage } from "@/features/lcms/school-management/components/use-page";
import { MonitorTrendChart } from "@/features/lcms/school-management/monitoring/monitor-charts";
import { dayMonth, formatCount, niceTop, totalWeeks } from "@/features/lcms/school-management/monitoring/monitor-model";
import type { TrainingMonitor } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import type { TeacherGap } from "@/features/lcms/school-management/teachers/class-teachers-model";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export function ClassTeachersPanels({ gaps, monitor, onAssign }: { gaps: ReadonlyArray<TeacherGap>; monitor: TrainingMonitor; onAssign?: (schoolId: string) => void }) {
  const missing = gaps.reduce((sum, gap) => sum + gap.classes, 0);
  const page = usePage(gaps, 5);
  const weeks = totalWeeks(monitor.units, monitor.weeks.length);
  const colors = { late: t.monitor.weak, onTime: t.monitor.good };
  return (
    <SchoolPanelRow>
      <SchoolPanel action={<LegendRow items={[[colors.onTime, "Đúng hạn"], [colors.late, "Trễ hoặc thiếu"]]} />} grow={WIDE} title="Sổ đầu bài mỗi tuần">
        <MonitorTrendChart
          domain={[0, niceTop(Math.max(...weeks.map((week) => week.lessons)))]}
          format={formatCount}
          height={200}
          label="Số tiết đã ghi sổ đầu bài đúng hạn và trễ hoặc thiếu theo tuần"
          points={weeks.map((week, i) => ({
            heading: `Tuần ${dayMonth(monitor.weeks[i].start)} – ${dayMonth(monitor.weeks[i].end)}`,
            label: dayMonth(monitor.weeks[i].start),
            texts: { late: `${formatCount(week.lessons - week.lessonsOnTime)} tiết`, onTime: `${formatCount(week.lessonsOnTime)} tiết` },
            values: week.lessons ? { late: week.lessons - week.lessonsOnTime, onTime: week.lessonsOnTime } : { late: null, onTime: null },
          }))}
          series={[{ color: colors.onTime, key: "onTime", label: "Đúng hạn" }, { color: colors.late, key: "late", label: "Trễ hoặc thiếu" }]}
          sinceFirst
        />
      </SchoolPanel>
      <SchoolPanel grow={NARROW} title={missing ? `${missing} lớp chưa có giáo viên` : "Lớp nào cũng có giáo viên"}>
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
          {page.items.map((gap) => (
            <Box component="li" key={gap.id} sx={{ alignItems: "center", borderBottom: 1, borderColor: t.color.divider, display: "flex", gap: 1.5, justifyContent: "space-between", py: 0.875, "&:last-of-type": { borderBottom: 0 } }}>
              <Box sx={{ minWidth: 0, typography: "body2" }}><Box component="span" sx={{ fontWeight: "fontWeightMedium" }}>{gap.name}</Box> <Box component="span" sx={{ color: "text.secondary" }}>{gap.note}</Box></Box>
              {onAssign ? <ErgButton aria-label={`Gán giáo viên cho ${gap.name}`} onClick={() => onAssign(gap.schoolId)} size="small" variant="outlined">Gán</ErgButton> : null}
            </Box>
          ))}
        </Box>
        <SchoolPager page={page} />
      </SchoolPanel>
    </SchoolPanelRow>
  );
}
