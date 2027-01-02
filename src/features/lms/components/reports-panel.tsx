import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgCard, ergCardRowSx, ErgPersonAvatar, ErgStatCards } from "@/components/erg-mui/erg-card-parts";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ErgLiveIndicator } from "@/components/erg-mui/erg-live-indicator";
import { ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import {
  completionBand,
  completionRows,
  filterRunsByPeriod,
  scoreBands,
  studentsNeedingSupport,
  summarizeRuns,
  topStudents,
  type ReportPeriod,
} from "@/features/lms/components/reports-panel-data";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";
import type { AssignmentRun, ClassroomSnapshot, ClassroomStudent } from "@/domain/school/classroom-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

interface ReportsPanelProps {
  selectedClass?: ClassroomSnapshot;
  selectedSchoolName: string;
  runs?: AssignmentRun[];
  students?: ClassroomStudent[];
  /** Last live refresh; shows the "Trực tiếp" pill when set. */
  updatedAt?: Date;
}

// Blue for what is on track, amber for what to look at: the number beside each bar carries the exact value.
const barColor = (low: boolean) => (low ? "warning.main" : t.color.primary);
const FIRST_ROWS = 10;
const SUPPORT_LIST_LIMIT = 8;

/** One bar per assignment with its whole title: names that begin alike stay apart. The dark mark is the average. */
function CompletionBars({ average, rows }: { average: number | null; rows: ReturnType<typeof completionRows> }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <Box component="ul" sx={{ display: "grid", gap: 1.5, listStyle: "none", m: 0, p: 0 }}>
        {(all ? rows : rows.slice(0, FIRST_ROWS)).map((row) => (
          <Box component="li" key={row.id} sx={{ alignItems: "center", columnGap: 1.5, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr) 44px", sm: "minmax(0, 2fr) minmax(0, 3fr) 44px" }, rowGap: 0.5 }}>
            <Box sx={{ gridColumn: { xs: "1 / -1", sm: "auto" }, minWidth: 0 }}>
              <Typography variant="body2">{row.title}</Typography>
              {row.due ? <Typography color="text.secondary" component="p" variant="caption">Hạn {row.due}</Typography> : null}
            </Box>
            <Box aria-hidden sx={{ bgcolor: t.color.divider, borderRadius: `${t.radius.chip}px`, height: 10, position: "relative" }}>
              <Box sx={{ bgcolor: barColor(completionBand(row.rate) === "low"), borderRadius: "inherit", height: "100%", width: `${row.rate}%` }} />
              {average === null ? null : <Box sx={{ bgcolor: t.monitor.mean, bottom: -3, left: `${average}%`, position: "absolute", top: -3, width: 2 }} />}
            </Box>
            <Typography sx={{ fontVariantNumeric: "tabular-nums", textAlign: "right" }} variant="subtitle2">{row.rate}%</Typography>
          </Box>
        ))}
      </Box>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between", mt: 1.5 }}>
        <Typography color="text.secondary" variant="caption">{average === null ? "" : `Vạch đen: trung bình ${average}%`} · cam: dưới 50%</Typography>
        {rows.length > FIRST_ROWS ? <ErgButton onClick={() => setAll(!all)} size="small" variant="text">{all ? "Thu gọn" : `Xem cả ${rows.length} bài`}</ErgButton> : null}
      </Box>
    </>
  );
}

/** Number of students per score range, as columns from one baseline. */
function ScoreColumns({ bands }: { bands: ReturnType<typeof scoreBands> }) {
  const top = Math.max(1, ...bands.map((band) => band.count));
  return (
    <Box component="ul" sx={{ display: "grid", gap: { sm: 2, xs: 1 }, gridTemplateColumns: `repeat(${bands.length}, minmax(0, 1fr))`, listStyle: "none", m: 0, p: 0 }}>
      {bands.map((band) => (
        <Box aria-label={`${band.label}: ${band.count} em`} component="li" key={band.label} sx={{ textAlign: "center" }}>
          <Box aria-hidden sx={{ display: "flex", flexDirection: "column", height: 150, justifyContent: "flex-end" }}>
            <Typography sx={{ fontVariantNumeric: "tabular-nums" }} variant="subtitle2">{band.count}</Typography>
            <Box sx={{ bgcolor: barColor(band.low), borderRadius: "4px 4px 0 0", height: `${(band.count / top) * 120}px`, mt: 0.5 }} />
          </Box>
          <Typography aria-hidden color="text.secondary" component="p" sx={{ borderTop: `1px solid ${t.color.border}`, pt: 0.75 }} variant="caption">{band.label}</Typography>
        </Box>
      ))}
    </Box>
  );
}

function StudentLines({ empty, low = false, students }: { empty: string; low?: boolean; students: ClassroomStudent[] }) {
  if (!students.length) return <Typography color="text.secondary" sx={{ borderTop: `1px solid ${t.color.divider}`, p: 2.5 }} variant="body2">{empty}</Typography>;
  return (
    <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
      {students.map((student) => (
        <Box component="li" key={student.id} sx={{ ...ergCardRowSx, py: 1.25 }}>
          <ErgPersonAvatar name={student.name} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography noWrap variant="subtitle2">{student.name}</Typography>
            <Typography color="text.secondary" component="p" variant="caption">{student.completedAssignments} bài đã nộp</Typography>
          </Box>
          <Typography sx={{ color: low ? "error.main" : "text.primary", fontVariantNumeric: "tabular-nums" }} variant="subtitle1">{student.averageScore}%</Typography>
        </Box>
      ))}
    </Box>
  );
}

export function ReportsPanel({ selectedClass, selectedSchoolName, runs = [], students = [], updatedAt }: ReportsPanelProps) {
  const [period, setPeriod] = useState<ReportPeriod>("30");
  const inPeriod = useMemo(() => filterRunsByPeriod(runs, period), [period, runs]);
  const rows = useMemo(() => completionRows(inPeriod), [inPeriod]);
  const summary = useMemo(() => summarizeRuns(inPeriod), [inPeriod]);
  const supportList = useMemo(() => studentsNeedingSupport(students), [students]);
  const bands = useMemo(() => scoreBands(students), [students]);
  const scored = bands.reduce((sum, band) => sum + band.count, 0);

  return (
    <TeacherPageFrame
      actions={
        <>
          {updatedAt ? <ErgLiveIndicator at={updatedAt} /> : null}
          <Tabs aria-label="Kỳ" onChange={(_, next: ReportPeriod) => setPeriod(next)} sx={ergSegmentedTabsSx} value={period}>
            <Tab label="7 ngày" value="7" />
            <Tab label="30 ngày" value="30" />
            <Tab label="Tất cả" value="all" />
          </Tabs>
        </>
      }
      description={[selectedSchoolName, selectedClass?.className].filter(Boolean).join(" · ")}
      title="Báo cáo lớp"
    >
      <ErgStatCards
        items={[
          { hint: `${summary.submitted} lượt nộp`, label: "Bài đã giao", value: summary.count },
          { hint: "số em nộp trên số em được giao", label: "Hoàn thành trung bình", value: summary.average === null ? null : `${summary.average}%` },
          { hint: "từ 80% học sinh hoàn thành", label: "Bài lớp làm tốt", value: summary.good },
          { hint: "điểm trung bình dưới 50%", label: "Cần hỗ trợ", tone: "danger", value: supportList.length },
        ]}
      />
      <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 2fr) minmax(0, 1fr)" } }}>
        <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
          <ErgCard title="Hoàn thành theo bài">
            {rows.length === 0 ? (
              <ErgEmptyState description="Giao bài cho lớp để xem tỷ lệ hoàn thành theo từng bài." title="Chưa có bài giao trong kỳ này" />
            ) : (
              <CompletionBars average={summary.average} key={`${selectedClass?.id}|${period}`} rows={rows} />
            )}
          </ErgCard>
          {scored ? (
            <ErgCard hint={`Số em theo điểm trung bình mọi bài đã nộp, ${scored} em có điểm`} title="Điểm của lớp">
              <ScoreColumns bands={bands} />
            </ErgCard>
          ) : null}
        </Box>
        <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
          <ErgCard flush title="Cần hỗ trợ">
            <StudentLines empty="Chưa có học sinh nào có điểm trung bình dưới 50%." low students={supportList.slice(0, SUPPORT_LIST_LIMIT)} />
          </ErgCard>
          {scored ? <ErgCard flush title="Điểm cao nhất lớp"><StudentLines empty="" students={topStudents(students)} /></ErgCard> : null}
        </Box>
      </Box>
    </TeacherPageFrame>
  );
}
