import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { useState } from "react";

import { LegendRow, NARROW, panelTableSx, SchoolPager, SchoolPanel, SchoolPanelRow, Segments, WIDE } from "@/features/lcms/school-management/components/school-ui";
import { usePage } from "@/features/lcms/school-management/components/use-page";
import { MonitorTrendChart } from "@/features/lcms/school-management/monitoring/monitor-charts";
import { MonitorNameButton } from "@/features/lcms/school-management/monitoring/monitor-ranking-panels";
import { absenceRate, attendanceRate, formatCount, formatPercent1, leftRate, missed, niceTop, percent } from "@/features/lcms/school-management/monitoring/monitor-model";
import type { MonitorView } from "@/features/lcms/school-management/monitoring/monitor-view";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const m = t.monitor;
/** Above this share of missed lessons the attendance figure is written in red. */
const MANY_ABSENT = 7;

const wideOnly = { display: { xs: "none", sm: "block" } } as const;
const Strip = ({ color, width }: { color: string; width: number }) => <Box component="span" sx={{ bgcolor: color, height: 8, width: `${width}%` }} />;

/** Who came, who was away and who left for good, per school or class and week by week. */
export function MonitorAttendancePanels({ view }: { view: MonitorView }) {
  const [order, setOrder] = useState<"absent" | "left">("absent");
  const sorted = [...view.rows].sort((a, b) => (order === "absent"
    ? (absenceRate(b.week) ?? -1) - (absenceRate(a.week) ?? -1)
    : (leftRate(b.unit) ?? 0) - (leftRate(a.unit) ?? 0) || b.unit.now.left - a.unit.now.left));
  const page = usePage(sorted, 10, order);
  const mostAbsent = Math.max(1, ...view.rows.map((row) => absenceRate(row.week) ?? 0));
  const mostLeft = Math.max(1, ...view.rows.map((row) => leftRate(row.unit) ?? 0));
  // In tenths, so a school with few absences gets an axis of 6% and not 8%.
  const top = niceTop(Math.max(...view.weeks.map((week) => absenceRate(week) ?? 0)) * 10) / 10;

  return (
    <SchoolPanelRow>
      <SchoolPanel
        action={(
          <Box sx={{ alignItems: "center", columnGap: 2, display: "flex", flexWrap: "wrap", rowGap: 1 }}>
            <LegendRow items={[[m.excused, "Có phép"], [m.weak, "Không phép"], [m.left, "Nghỉ hẳn"]]} />
            <Segments label="Sắp xếp" onChange={setOrder} options={[["absent", "Vắng nhiều"], ["left", "Nghỉ hẳn nhiều"]]} value={order} />
          </Box>
        )}
        grow={WIDE}
        title={`Tỉ lệ đi học và nghỉ từng ${view.unitWord}`}
      >
        <Table aria-label="Tỉ lệ đi học, vắng và nghỉ hẳn" sx={{ ...panelTableSx, tableLayout: { sm: "fixed" } }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: { sm: "31%" } }}>{view.school ? "Lớp" : "Trường"}</TableCell>
              <TableCell align="right" sx={{ width: { sm: "12%" } }}>Đi học</TableCell>
              <TableCell>Vắng</TableCell>
              <TableCell>Nghỉ hẳn</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {page.items.map((row) => {
              const away = absenceRate(row.week);
              const gone = leftRate(row.unit);
              return (
                <TableRow key={row.id}>
                  <TableCell><MonitorNameButton onClick={row.onOpen}>{row.fullName}</MonitorNameButton></TableCell>
                  <TableCell align="right" sx={{ color: away !== null && away > MANY_ABSENT ? "error.dark" : undefined, fontWeight: "fontWeightMedium" }}>{formatPercent1(attendanceRate(row.week))}</TableCell>
                  <TableCell title={`${row.week.excused} lượt có phép, ${row.week.absent} lượt không phép`}>
                    <Box sx={{ alignItems: "center", display: "grid", gap: 1.25, gridTemplateColumns: { sm: "46px minmax(0, 1fr)" } }}>
                      <Box component="span" sx={{ textAlign: { sm: "right" } }}>{formatPercent1(away)}</Box>
                      <Box sx={wideOnly}>
                        <Box sx={{ borderRadius: "0 4px 4px 0", display: "flex", gap: "2px", overflow: "hidden" }}>
                          <Strip color={m.excused} width={((percent(row.week.excused, row.week.turns) ?? 0) / mostAbsent) * 100} />
                          <Strip color={m.weak} width={((percent(row.week.absent, row.week.turns) ?? 0) / mostAbsent) * 100} />
                        </Box>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ alignItems: "center", display: "grid", gap: 1.25, gridTemplateColumns: { sm: "92px minmax(0, 1fr)" } }}>
                      <Box component="span" sx={{ textAlign: { sm: "right" }, whiteSpace: "nowrap" }}>{formatPercent1(gone)} <Box component="span" sx={{ color: "text.secondary" }}>· {row.unit.now.left} em</Box></Box>
                      <Box sx={{ ...wideOnly, "& > span": { borderRadius: "0 4px 4px 0", display: "block" } }}><Strip color={m.left} width={((gone ?? 0) / mostLeft) * 100} /></Box>
                    </Box>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        <SchoolPager page={page} />
      </SchoolPanel>
      <SchoolPanel action={<LegendRow items={[[m.weak, "Không phép"], [m.excused, "Có phép"]]} />} grow={NARROW} title="Tỉ lệ vắng theo tuần">
        <MonitorTrendChart
          domain={[0, top]}
          empty={view.weeks.some((week) => week.turns > 0) ? "Không có em nào vắng." : undefined}
          format={(value) => `${value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`}
          height={360}
          label="Tỉ lệ vắng có phép và không phép qua các tuần"
          points={view.weeks.map((week, i) => ({
            heading: `Tuần ${view.weekLabels[i]} · vắng ${formatPercent1(percent(missed(week), week.turns))}`,
            label: view.weekLabels[i],
            texts: { absent: `${formatCount(week.absent)} lượt`, excused: `${formatCount(week.excused)} lượt` },
            values: { absent: percent(week.absent, week.turns), excused: percent(week.excused, week.turns) },
          }))}
          series={[{ color: m.weak, key: "absent", label: "Không phép" }, { color: m.excused, key: "excused", label: "Có phép" }]}
          sinceFirst
        />
      </SchoolPanel>
    </SchoolPanelRow>
  );
}
