import { useMemo, useState } from "react";
import AssignmentTurnedInRoundedIcon from "@mui/icons-material/AssignmentTurnedInRounded";
import AssignmentRoundedIcon from "@mui/icons-material/AssignmentRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import SupportAgentRoundedIcon from "@mui/icons-material/SupportAgentRounded";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgLiveIndicator } from "@/components/erg-mui/erg-live-indicator";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { ErgStatTile } from "@/components/erg-mui/erg-stat-tile";
import { ergChartPalette } from "@/components/erg-mui/charts/erg-chart-theme";
import {
  completionBand,
  completionRows,
  filterRunsByPeriod,
  studentsNeedingSupport,
  summarizeRuns,
  type ReportPeriod,
} from "@/features/lms/components/reports-panel-data";
import type { AssignmentRun, ClassroomSnapshot, ClassroomStudent } from "@/domain/school/classroom-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

interface ReportsPanelProps {
  selectedClass?: ClassroomSnapshot;
  selectedSchoolName: string;
  classes?: ClassroomSnapshot[];
  runs?: AssignmentRun[];
  students?: ClassroomStudent[];
  onClassChange?: (classId: string) => void;
  /** Last live refresh; shows the "Trực tiếp" pill when set. */
  updatedAt?: Date;
}

const BAND_COLOR = { good: ergChartPalette.emerald, fair: ergChartPalette.amber, low: ergChartPalette.red } as const;
const BAND_LEGEND = [["good", "Từ 80%"], ["fair", "50–79%"], ["low", "Dưới 50%"]] as const;
const periodOptions = [
  { label: "7 ngày qua", value: "7" },
  { label: "30 ngày qua", value: "30" },
  { label: "Tất cả", value: "all" },
];
const cardSx = { border: 1, borderColor: t.color.border, borderRadius: `${t.radius.card}px`, boxShadow: "none", p: 2.5 } as const;

const SUPPORT_LIST_LIMIT = 8;

function initials(name: string) {
  return name.trim().split(/\s+/).slice(-2).map((part) => part[0]?.toUpperCase() ?? "").join("");
}

const FIRST_ROWS = 10;

/** One bar per assignment with its whole title: names that begin alike stay apart. The dark mark is the average. */
function CompletionBars({ average, rows }: { average: number | null; rows: ReturnType<typeof completionRows> }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <Box component="ul" sx={{ display: "grid", gap: 1.25, listStyle: "none", m: 0, mt: 2, p: 0 }}>
        {(all ? rows : rows.slice(0, FIRST_ROWS)).map((row) => (
          <Box component="li" key={row.id} sx={{ alignItems: "center", columnGap: 1.5, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr) 44px", sm: "minmax(0, 2fr) minmax(0, 3fr) 44px" }, rowGap: 0.5 }}>
            <Box sx={{ gridColumn: { xs: "1 / -1", sm: "auto" }, minWidth: 0 }}>
              <Typography variant="body2">{row.title}</Typography>
              {row.due ? <Typography color="text.secondary" component="p" variant="caption">Hạn {row.due}</Typography> : null}
            </Box>
            <Box aria-hidden sx={{ bgcolor: t.color.divider, borderRadius: "0 4px 4px 0", height: 14, position: "relative" }}>
              <Box sx={{ bgcolor: BAND_COLOR[completionBand(row.rate)], borderRadius: "inherit", height: "100%", width: `${row.rate}%` }} />
              {average === null ? null : <Box sx={{ bgcolor: t.monitor.mean, bottom: -3, left: `${average}%`, position: "absolute", top: -3, width: 2 }} />}
            </Box>
            <Typography sx={{ fontVariantNumeric: "tabular-nums", textAlign: "right" }} variant="subtitle2">{row.rate}%</Typography>
          </Box>
        ))}
      </Box>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between", mt: 1.5 }}>
        <Typography color="text.secondary" variant="caption">{average === null ? "" : `Vạch đen: trung bình ${average}%`}</Typography>
        {rows.length > FIRST_ROWS ? <ErgButton onClick={() => setAll(!all)} size="small" variant="text">{all ? "Thu gọn" : `Xem cả ${rows.length} bài`}</ErgButton> : null}
      </Box>
    </>
  );
}

export function ReportsPanel({ selectedClass, selectedSchoolName, classes = [], runs = [], students = [], onClassChange, updatedAt }: ReportsPanelProps) {
  const [period, setPeriod] = useState<ReportPeriod>("30");
  const inPeriod = useMemo(() => filterRunsByPeriod(runs, period), [period, runs]);
  const rows = useMemo(() => completionRows(inPeriod), [inPeriod]);
  const summary = useMemo(() => summarizeRuns(inPeriod), [inPeriod]);
  const supportList = useMemo(() => studentsNeedingSupport(students), [students]);
  const averageTone = summary.average == null ? "primary" : ({ good: "success", fair: "warning", low: "danger" } as const)[completionBand(summary.average)];

  return (
    <Box component="section" sx={{ p: { xs: 2, md: 3 } }}>
      <ErgPageHeader
        description={[selectedSchoolName, selectedClass?.className].filter(Boolean).join(" · ")}
        primaryAction={updatedAt ? <ErgLiveIndicator at={updatedAt} /> : undefined}
        title="Báo cáo lớp"
      />
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 240px))" }, mb: 2 }}>
        {classes.length > 0 && onClassChange ? (
          <ErgSelect
            label="Lớp"
            onChange={(event) => onClassChange(String(event.target.value))}
            options={classes.map((classroom) => ({ label: classroom.className, value: classroom.id }))}
            size="small"
            value={selectedClass?.id ?? ""}
          />
        ) : null}
        <ErgSelect label="Kỳ" onChange={(event) => setPeriod(event.target.value as ReportPeriod)} options={periodOptions} size="small" value={period} />
      </Box>
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" }, mb: 2 }}>
        <ErgStatTile icon={<AssignmentRoundedIcon />} label="Bài đã giao" value={summary.count} hint={`${summary.submitted} lượt nộp`} />
        <ErgStatTile
          icon={<AssignmentTurnedInRoundedIcon />}
          label="Hoàn thành trung bình"
          progress={summary.average}
          tone={averageTone}
          value={summary.average == null ? null : `${summary.average}%`}
        />
        <ErgStatTile icon={<EmojiEventsRoundedIcon />} label="Bài lớp làm tốt" value={summary.good} hint="Từ 80% học sinh hoàn thành" tone="success" />
        <ErgStatTile icon={<SupportAgentRoundedIcon />} label="Học sinh cần hỗ trợ" value={supportList.length} hint="Điểm trung bình dưới 50%" tone={supportList.length ? "danger" : "success"} />
      </Box>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 2fr) minmax(0, 1fr)" } }}>
        <Paper component="article" sx={cardSx}>
          <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "space-between" }}>
            <Typography component="h2" variant="subtitle1">Tỷ lệ hoàn thành theo bài</Typography>
            <Box sx={{ display: "flex", gap: 1.5 }}>
              {BAND_LEGEND.map(([band, label]) => (
                <Box key={band} sx={{ alignItems: "center", color: "text.secondary", display: "inline-flex", gap: 0.5, typography: "caption" }}>
                  <Box aria-hidden sx={{ bgcolor: BAND_COLOR[band], borderRadius: "3px", height: 10, width: 10 }} />
                  {label}
                </Box>
              ))}
            </Box>
          </Box>
          {rows.length === 0 ? (
            <ErgEmptyState description="Giao bài cho lớp để xem tỷ lệ hoàn thành theo từng bài." title="Chưa có bài giao trong kỳ này" />
          ) : (
            <CompletionBars average={summary.average} key={`${selectedClass?.id}|${period}`} rows={rows} />
          )}
        </Paper>
        <Paper component="article" sx={cardSx}>
          <Typography component="h2" variant="subtitle1">Học sinh cần hỗ trợ</Typography>
          {supportList.length === 0 ? (
            <Typography color="text.secondary" sx={{ mt: 1.5 }} variant="body2">
              Chưa có học sinh nào có điểm trung bình dưới 50%.
            </Typography>
          ) : (
            <Box component="ul" sx={{ display: "grid", gap: 1.25, listStyle: "none", m: 0, mt: 1.5, p: 0 }}>
              {supportList.slice(0, SUPPORT_LIST_LIMIT).map((student) => (
                <Box component="li" key={student.id} sx={{ alignItems: "center", display: "grid", gap: 1.25, gridTemplateColumns: "32px minmax(0, 1fr) auto" }}>
                  <Avatar sx={{ bgcolor: t.color.dangerSoft, color: t.color.danger, height: 32, typography: "caption", width: 32 }}>{initials(student.name)}</Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography noWrap variant="body2">{student.name}</Typography>
                    <Box aria-hidden sx={{ bgcolor: t.color.divider, borderRadius: `${t.radius.chip}px`, height: 4, mt: 0.5, overflow: "hidden" }}>
                      <Box sx={{ bgcolor: t.color.danger, height: "100%", width: `${Math.max(2, student.averageScore)}%` }} />
                    </Box>
                  </Box>
                  <Typography color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }} variant="body2">
                    {`${student.averageScore}%`}
                  </Typography>
                </Box>
              ))}
            </Box>
          )}
        </Paper>
      </Box>
    </Box>
  );
}
