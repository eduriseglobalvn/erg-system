import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { formatTimeVi } from "@/domain/formatters/format-date";
import { useRemindTeachers } from "@/features/class-log/reports/lesson-report-query";
import { LegendRow, NARROW, panelTableSx, SchoolPager, SchoolPanel, SchoolPanelRow, WIDE } from "@/features/lcms/school-management/components/school-ui";
import { usePage } from "@/features/lcms/school-management/components/use-page";
import { type ChartSeries, MonitorTrendChart } from "@/features/lcms/school-management/monitoring/monitor-charts";
import { change, formatCount, formatPercent, formatTenth, lastWeek, lessonLogRate, niceTop, percent, quality, qualityTrend, shortSchoolName, sumNow } from "@/features/lcms/school-management/monitoring/monitor-model";
import { MonitorKpis } from "@/features/lcms/school-management/monitoring/monitor-kpis";
import { MonitorTopPanel } from "@/features/lcms/school-management/monitoring/monitor-top-panel";
import type { MonitorRow, MonitorView } from "@/features/lcms/school-management/monitoring/monitor-view";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const m = t.monitor;
/** Periods behind the plan from which a class counts as far behind; the server groups schools' classes by the same line. */
const FAR_BEHIND = 3;
/** Fewer assignments a week than this per class are drawn in the warning colour. */
const FEW_ASSIGNMENTS = 1.5;
const FIRST_HOUR = 6;

const paced = ({ unit }: MonitorRow) => unit.now.classesOnPace + unit.now.classesSlightlyBehind + unit.now.classesFarBehind;

export function MonitorTeachingTab({ view }: { view: MonitorView }) {
  const { monitor, previous, week } = view;
  const now = (key: Parameters<typeof sumNow>[1]) => sumNow(monitor.units, key);
  const onPace = now("classesOnPace");
  const withLog = onPace + now("classesSlightlyBehind") + now("classesFarBehind");
  return (
    <>
      <MonitorKpis
        items={[
          { label: "Đúng tiến độ", note: `${formatCount(onPace)}/${formatCount(withLog)} lớp`, value: formatPercent(percent(onPace, withLog)) },
          { label: `Chậm từ ${FAR_BEHIND} tiết`, note: "lớp", value: formatCount(now("classesFarBehind")) },
          { change: change(lessonLogRate(week), lessonLogRate(previous), true), label: "Ghi sổ đầu bài đúng hạn", note: `${formatCount(week.lessonsOnTime)}/${formatCount(week.lessons)} tiết`, value: formatPercent(lessonLogRate(week)) },
          { label: "Chưa điểm danh", note: "tiết trong tuần", value: formatCount(now("unmarkedLessons")) },
          { label: "Lớp không có bài", note: "lớp trong tuần", value: formatCount(now("classesWithoutWork")) },
          { label: "Câu hỏi chờ trả lời", note: "của học sinh", value: formatCount(now("openQuestions")) },
        ]}
      />
      <SchoolPanelRow>
        <PacePanel view={view} />
        <MonitorTopPanel
          bars={(row) => {
            const rate = row.unit.now.assignments / Math.max(1, row.unit.classCount);
            const most = Math.max(1, ...view.rows.map(({ unit }) => unit.now.assignments / Math.max(1, unit.classCount)));
            return [{ color: rate < FEW_ASSIGNMENTS ? m.weak : m.good, share: (rate / most) * 100 }];
          }}
          empty="Chưa có lớp nào."
          lowestFirst
          rate={(row) => (row.unit.classCount ? row.unit.now.assignments / row.unit.classCount : null)}
          text={(rate) => (view.school ? formatCount(rate) : formatTenth(rate))}
          tip={(row) => `${row.fullName}: ${row.unit.now.assignments} bài giao trong tuần`}
          title="Bài giao mỗi lớp trong tuần"
          valueWidth={44}
          view={view}
        />
      </SchoolPanelRow>
      <SchoolPanelRow>
        <QualityPanel view={view} />
        <LivePanel view={view} />
      </SchoolPanelRow>
      <TeacherPanel view={view} />
    </>
  );
}

function PacePanel({ view }: { view: MonitorView }) {
  const slowest = Math.max(FAR_BEHIND * 2, ...view.rows.map(({ unit }) => unit.now.periodsBehind ?? 0));
  const share = (part: number, row: MonitorRow) => percent(part, paced(row)) ?? 0;
  return (
    <MonitorTopPanel
      bars={(row) => {
        const { classesFarBehind, classesOnPace, classesSlightlyBehind, periodsBehind } = row.unit.now;
        if (!view.school) return [{ color: m.good, share: share(classesOnPace, row) }, { color: m.pass, share: share(classesSlightlyBehind, row) }, { color: m.weak, share: share(classesFarBehind, row) }];
        const behind = periodsBehind ?? 0;
        // Length is how late a class is, so a class on time has no bar.
        return [{ color: behind < FAR_BEHIND ? m.pass : m.weak, share: (behind / slowest) * 100 }];
      }}
      empty="Chưa có lớp nào ghi sổ đầu bài trong thời gian này."
      grow={WIDE}
      legend={<LegendRow items={[...(view.school ? [] : [[m.good, "Đúng tiến độ"] as const]), [m.pass, `Chậm 1–${FAR_BEHIND - 1} tiết`], [m.weak, `Chậm từ ${FAR_BEHIND} tiết`]]} />}
      rate={(row) => (view.school ? row.unit.now.periodsBehind ?? null : paced(row) ? share(row.unit.now.classesFarBehind, row) * 100 + share(row.unit.now.classesSlightlyBehind, row) : null)}
      text={(rate, row) => (view.school ? (rate ? `chậm ${rate} tiết` : "đúng") : `${row.unit.now.classesOnPace}/${paced(row)} lớp`)}
      tip={(row) => (view.school
        ? `${row.fullName}: ${row.unit.now.periodsBehind ? `chậm ${row.unit.now.periodsBehind} tiết` : "đúng tiến độ"}`
        : `${row.fullName}: ${row.unit.now.classesOnPace} lớp đúng, ${row.unit.now.classesSlightlyBehind} lớp chậm 1–${FAR_BEHIND - 1} tiết, ${row.unit.now.classesFarBehind} lớp chậm từ ${FAR_BEHIND} tiết`)}
      title={`Tiến độ chương trình ở từng ${view.unitWord}`}
      valueWidth={92}
      view={view}
    />
  );
}

/** The quality curve on screen, with the best and the weakest school beside it or, for one school, the mean of all. */
function QualityPanel({ view }: { view: MonitorView }) {
  const cut = (weeks: ReadonlyArray<MonitorView["weeks"][number]>) => qualityTrend(weeks.slice(-view.weekCount));
  const ranked = view.allSchools.flatMap((unit) => {
    const value = quality(lastWeek(unit));
    return value === null ? [] : [{ unit, value }];
  }).sort((a, b) => b.value - a.value);
  const lines: Array<ChartSeries & { values: Array<number | null> }> = [
    { color: m.good, key: "own", kind: "line", label: view.school?.name ?? "Tất cả trường", values: qualityTrend(view.weeks) },
    ...(view.school
      ? [{ color: m.excused, key: "mean", kind: "line" as const, label: `Trung bình ${view.allSchools.length} trường`, values: qualityTrend(view.allWeeks) }]
      : ranked.length > 1
        ? [
          { color: m.best, key: "best", kind: "line" as const, label: `Cao nhất: ${shortSchoolName(ranked[0].unit.name)}`, values: cut(ranked[0].unit.weeks) },
          { color: m.weak, key: "worst", kind: "line" as const, label: `Thấp nhất: ${shortSchoolName(ranked[ranked.length - 1].unit.name)}`, values: cut(ranked[ranked.length - 1].unit.weeks) },
        ]
        : []),
  ];
  // The mean of the other schools alone says nothing about this one.
  if (lines[0].values.every((value) => value === null)) {
    return <SchoolPanel grow={WIDE} title="Chất lượng dạy theo tuần"><Box sx={{ color: "text.secondary" }}>Chưa có bài làm nào để đánh giá.</Box></SchoolPanel>;
  }
  const lowest = Math.min(...lines.flatMap((line) => line.values.filter((value) => value !== null)), 100);
  const floor = Math.max(0, Math.floor(lowest / 20) * 20);
  return (
    <SchoolPanel action={<LegendRow items={lines.map((line) => [line.color, line.label] as const)} />} grow={WIDE} title="Chất lượng dạy theo tuần">
      <MonitorTrendChart
        domain={[floor, 100]}
        format={(value) => formatCount(value)}
        height={280}
        label="Điểm chất lượng dạy học qua các tuần"
        points={view.weekLabels.map((label, i) => ({
          heading: `Tuần ${label}`,
          label,
          texts: Object.fromEntries(lines.map((line) => [line.key, formatCount(line.values[i])])),
          values: Object.fromEntries(lines.map((line) => [line.key, line.values[i]])),
        }))}
        series={lines}
        sinceFirst
      />
    </SchoolPanel>
  );
}

function LivePanel({ view }: { view: MonitorView }) {
  const { live } = view.monitor;
  const hours = live.hours.filter((item) => item.hour >= FIRST_HOUR || item.students > 0);
  return (
    <SchoolPanel action={<Box sx={{ color: "text.secondary", ...t.type.note }}>Lúc {formatTimeVi(live.at)}</Box>} grow={NARROW} title="Đang làm bài hôm nay">
      <Box sx={{ alignItems: "baseline", display: "flex", gap: 1.25 }}>
        <Box component="span" sx={{ fontVariantNumeric: "tabular-nums", ...t.type.display }}>{formatCount(live.now)}</Box>
        <Box component="span" sx={{ color: "text.secondary" }}>học sinh đang làm bài</Box>
      </Box>
      <MonitorTrendChart
        empty="Hôm nay chưa có em nào làm bài."
        domain={[0, niceTop(Math.max(0, ...hours.map((item) => item.students)))]}
        format={(value) => formatCount(value)}
        height={200}
        label="Số học sinh làm bài theo giờ trong ngày"
        points={hours.map((item) => ({ heading: `${item.hour}:00 – ${item.hour + 1}:00`, label: `${item.hour}h`, texts: { students: `${formatCount(item.students)} em` }, values: { students: item.students } }))}
        series={[{ color: m.good, key: "students", label: "Làm bài" }]}
      />
    </SchoolPanel>
  );
}

function TeacherPanel({ view }: { view: MonitorView }) {
  const remind = useRemindTeachers();
  const teachers = view.monitor.teachers.filter((teacher) => teacher.missingReports > 0);
  const page = usePage(teachers, 8);
  return (
    <SchoolPanel title="Giáo viên cần nhắc ghi sổ đầu bài">
      {teachers.length === 0 ? <Box sx={{ color: "text.secondary" }}>Không giáo viên nào thiếu sổ đầu bài trong 30 ngày qua.</Box> : (
        <TableContainer>
          <Table aria-label="Giáo viên cần nhắc ghi sổ đầu bài" sx={{ ...panelTableSx, minWidth: 460 }}>
            <TableHead>
              <TableRow><TableCell>Giáo viên</TableCell><TableCell align="right">Sổ đầu bài thiếu</TableCell><TableCell align="right">Lớp làm bài</TableCell><TableCell aria-label="Thao tác" /></TableRow>
            </TableHead>
            <TableBody>
              {page.items.map((teacher) => {
                const reminded = remind.isSuccess && remind.variables?.includes(teacher.id);
                return (
                  <TableRow key={teacher.id}>
                    <TableCell>
                      <Box sx={{ typography: "subtitle2" }}>{teacher.name || "Chưa có tên"}</Box>
                      <Box sx={{ color: "text.secondary", ...t.type.note }}>{teacher.classCount} lớp phụ trách</Box>
                    </TableCell>
                    <TableCell align="right">{teacher.missingReports} tiết</TableCell>
                    <TableCell align="right">{formatPercent(percent(teacher.done, teacher.assigned))}</TableCell>
                    <TableCell align="right">
                      {remind.canRemind ? <ErgButton aria-label={`Nhắc ${teacher.name}`} disabled={reminded} loading={remind.isPending && remind.variables?.includes(teacher.id)} onClick={() => remind.mutate([teacher.id])} size="small" variant="outlined">{reminded ? "Đã nhắc" : "Nhắc"}</ErgButton> : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <SchoolPager page={page} />
    </SchoolPanel>
  );
}
