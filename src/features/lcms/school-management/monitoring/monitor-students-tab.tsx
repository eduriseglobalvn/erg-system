import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { useState } from "react";

import { panelTableSx, SchoolPager, SchoolPanel, SchoolPanelRow, Segments, WIDE } from "@/features/lcms/school-management/components/school-ui";
import { usePage } from "@/features/lcms/school-management/components/use-page";
import { MonitorTrendChart } from "@/features/lcms/school-management/monitoring/monitor-charts";
import { change, formatCount, formatPercent, formatPercent1, niceTop, percent, sumNow } from "@/features/lcms/school-management/monitoring/monitor-model";
import { MonitorKpis } from "@/features/lcms/school-management/monitoring/monitor-kpis";
import { MonitorNameButton } from "@/features/lcms/school-management/monitoring/monitor-ranking-panels";
import { MonitorTopPanel } from "@/features/lcms/school-management/monitoring/monitor-top-panel";
import type { MonitorView } from "@/features/lcms/school-management/monitoring/monitor-view";
import type { MonitorStudent } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** On a phone the school and class move under the name. */
const fromSm = { display: { xs: "none", sm: "table-cell" } } as const;
const flagged = (on: boolean) => (on ? { color: "error.dark", fontWeight: "fontWeightMedium" } : undefined);

export function MonitorStudentsTab({ view }: { view: MonitorView }) {
  const { monitor, previous, week } = view;
  const { rules } = monitor;
  const now = (key: "absentOften" | "idle" | "joined" | "left" | "lowScore") => formatCount(sumNow(monitor.units, key));
  const students = monitor.units.reduce((sum, unit) => sum + unit.studentCount, 0);
  const weak = formatCount(rules.weakPercent * 10);
  return (
    <>
      <MonitorKpis
        items={[
          { change: change(week.watch, previous.watch, false, formatCount), label: "Cần quan tâm", note: `${formatPercent1(percent(week.watch, students))} học sinh`, value: formatCount(week.watch) },
          { label: `Vắng từ ${rules.absencePercent}% buổi`, note: `em, ${rules.signWeeks} tuần`, value: now("absentOften") },
          { label: "Không làm bài", note: `em, từ ${rules.idleWeeks} tuần`, value: now("idle") },
          { label: `Điểm dưới ${weak}`, note: "em", value: now("lowScore") },
          { label: "Nghỉ hẳn", note: `em từ ${view.since}`, value: now("left") },
          { label: "Mới vào học", note: `em từ ${view.since}`, value: now("joined") },
        ]}
      />
      <SchoolPanelRow>
        <SchoolPanel grow={WIDE} title="Số em cần quan tâm theo tuần">
          <MonitorTrendChart
            empty="Không có em nào cần quan tâm."
            domain={[0, niceTop(Math.max(...view.weeks.map((w) => w.watch)))]}
            format={(value) => formatCount(value)}
            height={310}
            label="Số học sinh cần quan tâm qua các tuần"
            points={view.weeks.map((w, i) => ({ heading: `Tuần ${view.weekLabels[i]}`, label: view.weekLabels[i], texts: { watch: `${formatCount(w.watch)} em` }, values: { watch: w.watch || w.assigned || w.turns ? w.watch : null } }))}
            series={[{ color: t.monitor.weak, key: "watch", label: "Cần quan tâm" }]}
            sinceFirst
          />
        </SchoolPanel>
        <MonitorTopPanel
          empty="Không có em nào cần quan tâm."
          rate={(row) => percent(row.unit.now.watch, row.unit.studentCount) || null}
          text={(rate, row) => `${formatPercent(rate)} · ${row.unit.now.watch} em`}
          tip={(row) => `${row.fullName}: ${row.unit.now.watch}/${row.unit.studentCount} em cần quan tâm`}
          title={`Cần quan tâm ở từng ${view.unitWord}`}
          valueWidth={84}
          view={view}
        />
      </SchoolPanelRow>
      <StudentTable view={view} />
    </>
  );
}

type Sign = "absentOften" | "all" | "idle" | "lowScore";

function StudentTable({ view }: { view: MonitorView }) {
  const [sign, setSign] = useState<Sign>("all");
  const { rules, studentTotal, students } = view.monitor;
  const list = sign === "all" ? students : students.filter((student) => student[sign]);
  const page = usePage(list, 10, sign);
  const placeOf = (student: MonitorStudent) => [view.school ? null : student.schoolName, student.className ?? "chưa xếp lớp"].filter(Boolean).join(", ");
  return (
    <SchoolPanel
      action={<Segments label="Lọc theo dấu hiệu" onChange={setSign} options={[["all", "Tất cả"], ["absentOften", "Vắng nhiều"], ["idle", "Không làm bài"], ["lowScore", "Điểm thấp"]]} value={sign} />}
      title="Học sinh cần quan tâm"
    >
      {list.length === 0 ? <Box sx={{ color: "text.secondary" }}>Không có em nào.</Box> : (
        <TableContainer>
          <Table aria-label="Học sinh cần quan tâm" sx={{ ...panelTableSx, minWidth: { xs: 470, sm: 700 } }}>
            <TableHead>
              <TableRow>
                <TableCell>Học sinh</TableCell>
                <TableCell sx={fromSm}>{view.school ? "Lớp" : "Trường, lớp"}</TableCell>
                <TableCell align="right">Vắng {rules.signWeeks} tuần</TableCell>
                <TableCell align="right">Không làm bài</TableCell>
                <TableCell align="right">Điểm TB</TableCell>
                <TableCell align="right">Dấu hiệu</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {page.items.map((student) => (
                <TableRow hover key={student.id}>
                  <TableCell sx={{ fontWeight: "fontWeightMedium" }}>
                    {student.classId
                      ? <MonitorNameButton onClick={() => view.openScores(student.schoolId, student.classId ?? "")}>{student.name}</MonitorNameButton>
                      : student.name}
                    <Box sx={{ color: "text.secondary", display: { sm: "none" }, ...t.type.note }}>{placeOf(student)}</Box>
                  </TableCell>
                  <TableCell sx={{ color: "text.secondary", ...fromSm }}>{placeOf(student)}</TableCell>
                  <TableCell align="right" sx={flagged(student.absentOften)}>{formatPercent(student.absencePercent)}</TableCell>
                  <TableCell align="right" sx={flagged(student.idle)}>{student.idleWeeks ? `${student.idleWeeks} tuần` : "0"}</TableCell>
                  <TableCell align="right" sx={flagged(student.lowScore)}>{formatCount(student.averagePercent === null ? null : student.averagePercent * 10)}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: "fontWeightMedium" }}>{[student.absentOften, student.idle, student.lowScore].filter(Boolean).length}/3</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <SchoolPager page={page} />
      <Box sx={{ color: "text.secondary", ...t.type.note }}>
        Từ {rules.signs} trong 3 dấu hiệu: vắng từ {rules.absencePercent}% buổi (ít nhất {rules.absenceMinimum} buổi), {rules.idleWeeks} tuần không làm bài, điểm dưới {formatCount(rules.weakPercent * 10)}.
        {studentTotal > students.length ? ` Hiện ${students.length} em nặng nhất trong ${formatCount(studentTotal)} em.` : null}
      </Box>
    </SchoolPanel>
  );
}
