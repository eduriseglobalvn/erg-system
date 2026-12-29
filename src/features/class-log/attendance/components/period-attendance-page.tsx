import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import FileDownloadIcon from "@mui/icons-material/FileDownloadOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgEmptyState, ErgErrorState, ErgLoadingSkeleton, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import { inputDateToVi } from "@/domain/formatters/format-date";
import { AttendanceDateField } from "@/features/lms/components/attendance/attendance-date-field";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

import { attendanceCopy, countLabel, markLabels, unsentReason } from "../attendance-copy";
import { ATTENDANCE_MARKS, type LessonLogPeriod, type RailGroup } from "../attendance-model";
import { usePeriodAttendance, type PeriodAttendanceController } from "../use-period-attendance";
import { AttendanceSheet } from "./attendance-sheet";
import { LogBar, LogSidePanel } from "./log-side-panel";
import { PeriodRail } from "./period-rail";
import { MARK_TINT, StudentAttendanceList } from "./student-attendance-list";

const { color, radius } = ergEnterpriseTokens;
const cardSx = { bgcolor: color.surface, border: `1px solid ${color.border}`, borderRadius: `${radius.card}px` } as const;
type M = { m: PeriodAttendanceController };

function Counts({ m }: M) {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
      {ATTENDANCE_MARKS.filter((mark) => mark === "present" || m.counts[mark] > 0).map((mark) => (
        <Typography component="span" key={mark} sx={{ bgcolor: MARK_TINT[mark].bg, borderRadius: `${radius.chip}px`, color: MARK_TINT[mark].color, px: 1.25, py: 0.5 }} variant="caption">
          <strong>{m.counts[mark]}</strong> {countLabel(markLabels[mark])}
        </Typography>
      ))}
    </Box>
  );
}

function PeriodView({ group, m, period, wide }: M & { group: RailGroup; period: LessonLogPeriod; wide: boolean }) {
  let roster = (
    <StudentAttendanceList
      activeStudentId={m.activeStudentId}
      marks={m.marks}
      onActive={m.setActiveStudentId}
      onKeyDown={m.onKeyDown}
      onMark={m.setMark}
      roster={m.students}
      students={m.visibleStudents}
    />
  );
  if (m.rosterQuery.isError) roster = <LoadError onRetry={() => void m.rosterQuery.refetch()} />;
  else if (m.rosterQuery.isPending) roster = <Box aria-busy="true" sx={{ p: 2 }}><ErgLoadingSkeleton rows={4} /></Box>;
  return (
    // The list stops at 648px so the marks stay beside the name; the log takes the rest of the width.
    <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { md: "minmax(0, 648px) minmax(260px, 1fr)", xs: "minmax(0, 1fr)" } }}>
      <Box sx={{ ...cardSx, minWidth: 0, overflow: "hidden" }}>
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between", px: { md: 2, xs: 1.5 }, py: 1.25 }}>
          <Typography color="text.secondary" variant="body2">{group.subjectName} · {m.students.length} học sinh</Typography>
          <Counts m={m} />
        </Box>
        {group.periods.length > 1 ? (
          <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, pb: 1.25, px: { md: 2, xs: 1.5 } }}>
            <Tabs aria-label="Chọn tiết" onChange={(_, value: number) => m.selectPeriod(value)} sx={ergSegmentedTabsSx} value={period.periodNo}>
              {group.periods.map((item) => <Tab key={item.periodNo} label={`Tiết ${item.periodNo}`} value={item.periodNo} />)}
            </Tabs>
            {m.nextPeriod ? <ErgButton onClick={m.applyToNext} variant="text">Áp dụng cho tiết {m.nextPeriod.periodNo}</ErgButton> : null}
          </Box>
        ) : null}
        <Box sx={{ alignItems: "center", display: "flex", gap: 1, pb: 1.25, px: { md: 2, xs: 1.5 } }}>
          <ErgSearchField onChange={(event) => m.setSearch(event.target.value)} placeholder="Tìm học sinh…" slotProps={{ htmlInput: { "aria-label": "Tìm học sinh" } }} value={m.search} />
          <ErgIconButton label="Xuất Excel" onClick={m.exportExcel} sx={{ height: 44, width: 44 }}><FileDownloadIcon /></ErgIconButton>
        </Box>
        {roster}
        {wide ? <Typography color="text.secondary" component="p" sx={{ borderTop: `1px solid ${color.divider}`, px: 2, py: 1 }} variant="caption">{attendanceCopy.shortcuts}</Typography> : null}
      </Box>
      {wide ? <LogSidePanel m={m} period={period} /> : <LogBar key={group.key} m={m} period={period} />}
    </Box>
  );
}

const LoadError = ({ onRetry }: { onRetry: () => void }) => (
  <ErgErrorState action={<ErgButton onClick={onRetry} variant="outlined">Thử lại</ErgButton>} description={attendanceCopy.loadError} title="Lỗi tải" />
);

/** /teacher/attendance: attendance by timetable period, saved together with the class-log entry. */
export function PeriodAttendancePage() {
  const m = usePeriodAttendance();
  const wide = useMediaQuery(useTheme().breakpoints.up("md"), { noSsr: true });
  const navigate = useNavigate();
  const [dropping, setDropping] = useState("");
  const [view, setView] = useState<"period" | "sheet">("period");

  let body;
  if (m.dayQuery.isPending) body = <Box aria-busy="true"><ErgLoadingSkeleton /></Box>;
  else if (m.dayQuery.isError) body = <LoadError onRetry={() => void m.dayQuery.refetch()} />;
  else if (!m.group || !m.period) body = <ErgEmptyState description={attendanceCopy.empty} title="Không có tiết trong ngày này" />;
  else if (view === "period") body = <PeriodView group={m.group} m={m} period={m.period} wide={wide} />;
  else {
    body = (
      <Box sx={{ ...cardSx, overflow: "hidden" }}>
        {m.rosterQuery.isError ? <LoadError onRetry={() => void m.rosterQuery.refetch()} /> : m.rosterQuery.isPending ? <Box aria-busy="true" sx={{ p: 2 }}><ErgLoadingSkeleton rows={4} /></Box> : (
          <AttendanceSheet
            className={m.group.className}
            classId={m.group.classId}
            date={m.date}
            onOpenDate={(date) => { m.setDate(date); setView("period"); }}
            students={m.students}
            subjectId={m.period.subjectId}
            subjectName={m.group.subjectName}
          />
        )}
      </Box>
    );
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2, p: { md: 3, xs: 2 } }}>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: { sm: 1.5, xs: 1 } }}>
        <Typography component="h1" sx={{ flex: "1 1 170px", order: { sm: 0, xs: -2 } }} variant="h1">{m.group ? `${attendanceCopy.title} ${m.group.className}` : attendanceCopy.title}</Typography>
        {m.pendingCount > 0 ? <ErgStatusChip label={`${attendanceCopy.offlinePending} (${m.pendingCount})`} tone="warning" /> : null}
        <Tabs aria-label="Kiểu xem" onChange={(_, value: "period" | "sheet") => setView(value)} sx={ergSegmentedTabsSx} value={view}>
          <Tab label="Theo tiết" value="period" />
          <Tab label="Bảng tổng" value="sheet" />
        </Tabs>
        <Box sx={{ width: 170 }}><AttendanceDateField onChange={m.setDate} value={m.date} /></Box>
        <ErgButton onClick={() => void navigate({ href: teacherPath("/class-log") })} sx={{ order: { sm: 0, xs: -1 } }} variant="text">Xem cả tuần</ErgButton>
      </Box>
      {m.unsent.map((item) => (
        <Alert
          action={
            <>
              <ErgButton color="inherit" onClick={() => m.reopenUnsent(item)} size="small" variant="outlined">Mở lại</ErgButton>
              <ErgButton color="inherit" onClick={() => setDropping(item.id)} size="small" variant="text">Bỏ</ErgButton>
            </>
          }
          key={item.id}
          severity="warning"
        >
          {`Điểm danh tiết ${item.input.periodNo} ngày ${inputDateToVi(item.input.date)} chưa vào hệ thống. ${unsentReason(item.reason)} Dữ liệu vẫn giữ trên máy này.`}
        </Alert>
      ))}
      {m.groups.length ? <PeriodRail dirty={m.dirty} groups={m.groups} onSelect={m.selectGroup} selectedKey={m.group?.key ?? null} /> : null}
      {body}
      <ErgConfirmDialog
        confirmLabel="Bỏ"
        description="Điểm danh này chưa vào hệ thống. Bỏ rồi thì không lấy lại được."
        destructive
        onCancel={() => setDropping("")}
        onConfirm={() => { void m.discardUnsent(dropping); setDropping(""); }}
        open={dropping !== ""}
        title="Bỏ điểm danh chưa gửi?"
      />
      {/* Closing it keeps what was typed: only a button drops one of the two copies. */}
      <ErgDialog
        actions={
          <>
            <ErgButton onClick={m.closeClash} variant="text">Để sau</ErgButton>
            <ErgButton disabled={m.saving} onClick={() => void m.resolveClash(false)} variant="outlined">Lấy bản mới</ErgButton>
            <ErgButton loading={m.saving} onClick={() => void m.resolveClash(true)} variant="contained">Lưu bản của tôi</ErgButton>
          </>
        }
        maxWidth="xs"
        onClose={m.closeClash}
        open={m.clash}
        title="Có hai bản điểm danh khác nhau"
      >
        <Typography color="text.secondary" variant="body2">Điểm danh hoặc sổ của tiết này vừa được sửa ở nơi khác (máy khác hoặc người khác). Lưu bản của bạn sẽ thay bản đó. Lấy bản mới sẽ bỏ phần bạn vừa nhập.</Typography>
      </ErgDialog>
    </Box>
  );
}
