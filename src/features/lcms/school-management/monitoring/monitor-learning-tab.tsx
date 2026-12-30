import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";

import { ErgRankEmblem } from "@/components/erg-mui/erg-tier";
import { TIER_KEYS, TIER_NAMES } from "@/domain/student-tier/tiers";
import { LegendRow, NARROW, panelTableSx, SchoolPager, SchoolPanel, SchoolPanelRow, WIDE } from "@/features/lcms/school-management/components/school-ui";
import { usePage } from "@/features/lcms/school-management/components/use-page";
import { ColumnChart, MonitorTrendChart } from "@/features/lcms/school-management/monitoring/monitor-charts";
import { attendanceRate, averageScore, didRate, formatCount, formatPercent, formatPercent1, lateRate, meanScore, percent, weakRate } from "@/features/lcms/school-management/monitoring/monitor-model";
import { MonitorKpis } from "@/features/lcms/school-management/monitoring/monitor-kpis";
import { MonitorNameButton } from "@/features/lcms/school-management/monitoring/monitor-ranking-panels";
import { MonitorTopPanel } from "@/features/lcms/school-management/monitoring/monitor-top-panel";
import type { MonitorView } from "@/features/lcms/school-management/monitoring/monitor-view";
import type { MonitorWeek } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const m = t.monitor;
/** A test mean this far under the practice mean is written in red: the class practises but does not keep it. */
const WIDE_GAP = 60;

const practice = (week: MonitorWeek) => meanScore(week.practiceSum, week.practiceCount);
const test = (week: MonitorWeek) => meanScore(week.testSum, week.testCount);
const signed = (value: number) => `${value < 0 ? "−" : "+"}${formatCount(Math.abs(Math.round(value)))}`;

export function MonitorLearningTab({ view }: { view: MonitorView }) {
  const { week } = view;
  const [practised, tested] = [practice(week), test(week)];
  const missing = week.tasks - week.onTime - week.late;
  return (
    <>
      <MonitorKpis
        items={[
          { label: "Điểm luyện tập", note: "trên 1000", value: formatCount(practised) },
          { label: "Điểm kiểm tra", note: tested === null ? "tuần này không có" : "trên 1000", value: formatCount(tested) },
          { label: "Chênh lệch", note: "kiểm tra so với luyện tập", value: practised === null || tested === null ? "—" : signed(tested - practised) },
          { label: "Nộp đúng hạn", note: `${formatCount(week.onTime)} lượt bài`, value: formatPercent(percent(week.onTime, week.tasks)) },
          { label: "Nộp trễ", note: `${formatCount(week.late)} lượt bài`, value: formatPercent(lateRate(week)) },
          { label: "Chưa nộp", note: `${formatCount(missing)} lượt bài`, value: formatPercent(percent(missing, week.tasks)) },
        ]}
      />
      <SchoolPanelRow>
        <SchoolPanel action={<LegendRow items={[[m.good, "Đúng hạn"], [m.weak, "Trễ hạn"], [m.none, "Chưa nộp"]]} />} grow={WIDE} title="Nộp bài đúng hạn theo tuần">
          <MonitorTrendChart
            domain={[0, 100]}
            format={formatPercent}
            height={320}
            label="Tỉ lệ nộp bài đúng hạn, trễ hạn và chưa nộp qua các tuần"
            points={view.weeks.map((w, i) => {
              const parts = { late: w.late, none: w.tasks - w.onTime - w.late, onTime: w.onTime };
              return {
                heading: `Tuần ${view.weekLabels[i]}`,
                label: view.weekLabels[i],
                texts: Object.fromEntries(Object.entries(parts).map(([key, count]) => [key, `${formatPercent(percent(count, w.tasks))} · ${formatCount(count)} lượt`])),
                values: Object.fromEntries(Object.entries(parts).map(([key, count]) => [key, percent(count, w.tasks)])),
              };
            })}
            series={[{ color: m.good, key: "onTime", label: "Đúng hạn" }, { color: m.weak, key: "late", label: "Trễ hạn" }, { color: m.none, key: "none", label: "Chưa nộp" }]}
            sinceFirst
          />
        </SchoolPanel>
        <TierPanel view={view} />
      </SchoolPanelRow>
      <SchoolPanelRow>
        <PracticeAndTestPanel view={view} />
        <MonitorTopPanel
          empty="Tuần này không có bài nộp trễ."
          rate={(row) => lateRate(row.week) || null}
          text={(rate) => formatPercent(rate)}
          tip={(row) => `${row.fullName}: ${row.week.late}/${row.week.tasks} lượt bài nộp trễ`}
          title="Nộp trễ nhiều nhất"
          valueWidth={44}
          view={view}
        />
      </SchoolPanelRow>
      <LowestClassesPanel view={view} />
    </>
  );
}

function TierPanel({ view }: { view: MonitorView }) {
  const counts = TIER_KEYS.map((key) => ({ key, students: view.monitor.units.reduce((sum, unit) => sum + (unit.tiers.find((tier) => tier.key === key)?.students ?? 0), 0) })).reverse();
  const total = counts.reduce((sum, tier) => sum + tier.students, 0);
  const most = Math.max(1, ...counts.map((tier) => tier.students));
  return (
    <SchoolPanel grow={NARROW} title="Xếp hạng của học sinh">
      {total === 0 ? <Box sx={{ color: "text.secondary" }}>Chưa có học sinh nào được xếp hạng trong mùa này.</Box> : (
        <Box component="ul" sx={{ display: "flex", flex: 1, flexDirection: "column", gap: 1, justifyContent: "space-between", listStyle: "none", m: 0, p: 0 }}>
          {counts.map(({ key, students }) => (
            <Box component="li" key={key} sx={{ alignItems: "center", display: "grid", gap: 1.25, gridTemplateColumns: "26px 78px minmax(0, 1fr) 84px", ...t.type.small }}>
              <ErgRankEmblem label="" size={26} tier={key} />
              <Box component="span" sx={{ fontWeight: "fontWeightMedium" }}>{TIER_NAMES[key]}</Box>
              <Box aria-hidden sx={{ bgcolor: t.tierLine[key], borderRadius: "0 4px 4px 0", height: 12, minWidth: students ? 3 : 0, width: `${(students / most) * 100}%` }} />
              <Box component="span" sx={{ fontVariantNumeric: "tabular-nums", textAlign: "right" }}>
                <Box component="strong" sx={{ fontWeight: "fontWeightMedium" }}>{formatCount(students)}</Box> <Box component="span" sx={{ color: "text.secondary" }}>{formatPercent(percent(students, total))}</Box>
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </SchoolPanel>
  );
}

function PracticeAndTestPanel({ view }: { view: MonitorView }) {
  const rows = view.rows.map((row) => ({ practised: practice(row.week), row, tested: test(row.week) })).filter(({ practised, tested }) => practised !== null || tested !== null);
  const page = usePage(rows, view.school ? 12 : 8);
  return (
    <SchoolPanel action={<LegendRow items={[[m.pass, "Luyện tập"], [m.good, "Kiểm tra"]]} />} grow={WIDE} title={`Luyện tập và kiểm tra ở từng ${view.unitWord}`}>
      {rows.length === 0 ? <Box sx={{ color: "text.secondary" }}>Tuần này chưa có bài nào được chấm.</Box> : (
        <ColumnChart
          axis={["0", "250", "500", "750", "1.000"]}
          columns={page.items.map(({ practised, row, tested }) => ({
            bars: [{ color: m.pass, share: (practised ?? 0) / 10 }, { color: m.good, share: (tested ?? 0) / 10 }],
            id: row.id,
            name: row.name,
            onClick: row.onOpen,
            tip: `${row.fullName}: luyện tập ${formatCount(practised)}, kiểm tra ${formatCount(tested)}`,
            tone: practised !== null && tested !== null && tested - practised <= -WIDE_GAP ? "error.dark" : "text.primary",
            value: practised === null || tested === null ? "—" : signed(tested - practised),
          }))}
          label={`Điểm luyện tập và kiểm tra ở từng ${view.unitWord}`}
        />
      )}
      {rows.length ? <Box sx={{ color: "text.secondary", ...t.type.note }}>Số dưới cột: kiểm tra cao hơn hay thấp hơn luyện tập bao nhiêu điểm</Box> : null}
      <SchoolPager page={page} />
    </SchoolPanel>
  );
}

function LowestClassesPanel({ view }: { view: MonitorView }) {
  const { lowestClasses } = view.monitor;
  if (!lowestClasses.length) return null;
  return (
    <SchoolPanel title={view.school ? "Lớp điểm thấp nhất của trường" : "Lớp điểm thấp nhất ở các trường"}>
      <TableContainer>
        <Table aria-label="Lớp điểm thấp nhất" sx={{ ...panelTableSx, minWidth: 520 }}>
          <TableHead>
            <TableRow><TableCell>Lớp</TableCell><TableCell align="right">Điểm TB</TableCell><TableCell align="right">Làm bài</TableCell><TableCell align="right">Dưới 500</TableCell><TableCell align="right">Đi học</TableCell></TableRow>
          </TableHead>
          <TableBody>
            {lowestClasses.map((item) => {
              const week = item.week as MonitorWeek;
              return (
                <TableRow hover key={item.id}>
                  <TableCell>
                    <MonitorNameButton onClick={() => view.openScores(item.schoolId, item.id)}>Lớp {item.name}</MonitorNameButton>
                    {view.school ? null : <Box sx={{ color: "text.secondary", ...t.type.note }}>{item.schoolName}</Box>}
                  </TableCell>
                  <TableCell align="right">{formatCount(averageScore(week))}</TableCell>
                  <TableCell align="right">{formatPercent(didRate(week))}</TableCell>
                  <TableCell align="right" sx={{ color: "error.dark", fontWeight: "fontWeightMedium" }}>{formatPercent(weakRate(week))}</TableCell>
                  <TableCell align="right">{formatPercent1(attendanceRate(week))}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </SchoolPanel>
  );
}
