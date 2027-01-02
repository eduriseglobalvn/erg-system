import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import CheckIcon from "@mui/icons-material/Check";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import FileDownloadIcon from "@mui/icons-material/FileDownloadOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ergCardSx } from "@/components/erg-mui/erg-card-parts";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgEmptyState, ErgErrorState, ErgLoadingSkeleton, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import { inputDateToVi } from "@/domain/formatters/format-date";
import { AttendanceDateField } from "@/features/lms/components/attendance/attendance-date-field";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

import { attendanceCopy, markLabels, savedLabel, unsentReason } from "../attendance-copy";
import { ATTENDANCE_MARKS, type LessonLogPeriod, type RailGroup } from "../attendance-model";
import type { UnsentAttendance } from "../attendance-outbox";
import { usePeriodAttendance, type PeriodAttendanceController } from "../use-period-attendance";
import { AttendanceSheet } from "./attendance-sheet";
import { weekdayVi } from "../../domain/class-log-week";
import { PeriodRail } from "./period-rail";
import { MARK_TINT, StudentAttendanceList } from "./student-attendance-list";

const { color, radius, size, type } = ergEnterpriseTokens;
type M = { m: PeriodAttendanceController };

function Counts({ m }: M) {
  return (
    <Box sx={{ columnGap: { md: 3, xs: 2.5 }, display: "flex", flexWrap: "wrap" }}>
      {ATTENDANCE_MARKS.map((mark) => (
        <Box key={mark} sx={{ alignItems: { md: "baseline", xs: "center" }, display: "flex", flexDirection: { md: "row", xs: "column" }, gap: { md: 0.75, xs: 0 } }}>
          <Box component="strong" sx={{ ...type.stat, color: m.counts[mark] ? MARK_TINT[mark].color : color.textSoft, fontVariantNumeric: "tabular-nums" }}>{m.counts[mark]}</Box>
          <Typography color="text.secondary" component="span" sx={type.small}>{markLabels[mark]}</Typography>
        </Box>
      ))}
    </Box>
  );
}

/** Where the last click is: every click saves itself, so this line is the only proof the teacher gets. */
function SaveStatus({ m }: M) {
  if (m.saveState === "held") {
    return (
      <>
        <ErgStatusChip label={attendanceCopy.held} tone="warning" />
        <ErgButton onClick={m.retry} size="small" variant="outlined">Lưu</ErgButton>
        <ErgButton onClick={m.discard} size="small" variant="text">Bỏ thay đổi</ErgButton>
      </>
    );
  }
  if (m.saveState === "saved") {
    return (
      <Typography component="span" sx={{ alignItems: "center", bgcolor: MARK_TINT.present.bg, borderRadius: `${radius.chip}px`, color: MARK_TINT.present.color, display: "inline-flex", fontWeight: "fontWeightBold", gap: 0.5, px: 1.25, py: 0.5 }} variant="caption">
        <CheckIcon sx={{ fontSize: size.iconSm }} />{savedLabel(m.savedPeriods)}
      </Typography>
    );
  }
  const text = m.saveState === "saving" ? attendanceCopy.saving : m.saveState === "queued" ? attendanceCopy.offlinePending : "";
  return text ? <Typography color="text.secondary" component="span" variant="body2">{text}</Typography> : null;
}

function PeriodView({ group, m, period }: M & { group: RailGroup; period: LessonLogPeriod }) {
  const navigate = useNavigate();
  const notice = m.locked ? attendanceCopy.locked : m.started ? "" : attendanceCopy.notStarted;
  let roster = (
    <StudentAttendanceList
      activeStudentId={m.activeStudentId}
      disabled={!m.editable}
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
    <>
      <Box sx={{ ...ergCardSx, alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "space-between", px: { md: 2.5, xs: 2 }, py: 1.5 }}>
        <Counts m={m} />
        <Box sx={{ alignItems: "center", display: "flex", flex: { md: "none", xs: "1 1 100%" }, flexWrap: "wrap", gap: 1 }}>
          <Box role="status" sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}><SaveStatus m={m} /></Box>
          <Box sx={{ flex: 1, minWidth: { md: 220, xs: "100%" } }}>
            <ErgSearchField onChange={(event) => m.setSearch(event.target.value)} placeholder="Tìm tên hoặc số thứ tự…" slotProps={{ htmlInput: { "aria-label": "Tìm học sinh theo tên hoặc số thứ tự" } }} value={m.search} />
          </Box>
        </Box>
      </Box>
      {group.periods.length > 1 ? (
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
          <Tabs aria-label="Chọn tiết" onChange={(_, value: number) => m.selectPeriod(value)} sx={ergSegmentedTabsSx} value={period.periodNo}>
            {group.periods.map((item) => <Tab key={item.periodNo} label={`Tiết ${item.periodNo}`} value={item.periodNo} />)}
          </Tabs>
          {m.nextPeriod && m.editable ? <ErgButton onClick={m.applyToNext} variant="text">Áp dụng cho tiết {m.nextPeriod.periodNo}</ErgButton> : null}
        </Box>
      ) : null}
      {notice ? <Alert severity="info">{notice}</Alert> : null}
      <Box sx={{ ...ergCardSx, overflow: "hidden" }}>{roster}</Box>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between" }}>
      <Typography color="text.secondary" component="p" sx={{ flex: "1 1 240px" }} variant="caption">
        {attendanceCopy.hint}<Box component="span" sx={{ display: { md: "inline", xs: "none" } }}> {attendanceCopy.shortcuts}</Box>
      </Typography>
      <ErgButton endIcon={<ChevronRightIcon />} onClick={() => void navigate({ href: teacherPath("/class-log") })} sx={{ color: "primary.main" }} variant="text">Mở sổ đầu bài</ErgButton>
      </Box>
    </>
  );
}

const LoadError = ({ onRetry }: { onRetry: () => void }) => (
  <ErgErrorState action={<ErgButton onClick={onRetry} variant="outlined">Thử lại</ErgButton>} description={attendanceCopy.loadError} title="Lỗi tải" />
);

/** /teacher/attendance: attendance by timetable period, saved together with the class-log entry. */
export function PeriodAttendancePage() {
  const m = usePeriodAttendance();
  const [dropping, setDropping] = useState<UnsentAttendance | null>(null);
  const [view, setView] = useState<"period" | "sheet">("period");

  let body;
  if (m.dayQuery.isPending) body = <Box aria-busy="true"><ErgLoadingSkeleton /></Box>;
  else if (m.dayQuery.isError) body = <LoadError onRetry={() => void m.dayQuery.refetch()} />;
  else if (!m.group || !m.period) body = <ErgEmptyState description={attendanceCopy.empty} title="Không có tiết trong ngày này" />;
  else if (view === "period") body = <PeriodView group={m.group} m={m} period={m.period} />;
  else {
    body = (
      <Box sx={{ ...ergCardSx, overflow: "hidden" }}>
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
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 } }}>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: { md: 2, xs: 1.25 }, justifyContent: "space-between" }}>
        <Box sx={{ flex: "1 1 240px", minWidth: 0 }}>
          <Typography component="h1" sx={type.pageTitle}>{attendanceCopy.title}</Typography>
          <Typography color="text.secondary" sx={{ fontSize: { md: type.pageLead.fontSize, xs: type.small.fontSize } }}>
            {[`${weekdayVi(m.date)}, ${inputDateToVi(m.date)}`, m.group ? `Lớp ${m.group.className}` : "", m.group?.subjectName, m.students.length ? `${m.students.length} học sinh` : ""].filter(Boolean).join(" · ")}
          </Typography>
        </Box>
        {m.pendingCount > 0 ? <ErgStatusChip label={`${attendanceCopy.offlinePending} (${m.pendingCount})`} tone="warning" /> : null}
        <Box sx={{ alignItems: "center", display: "flex", flex: { md: "none", xs: "1 1 100%" }, flexWrap: "wrap", gap: 1 }}>
          <Tabs aria-label="Kiểu xem" onChange={(_, value: "period" | "sheet") => setView(value)} sx={{ ...ergSegmentedTabsSx, flex: { md: "none", xs: "1 1 100%" }, "& .MuiTab-root": { ...ergSegmentedTabsSx["& .MuiTab-root"], flex: { xs: 1, md: "none" } } }} value={view}>
            <Tab label="Theo tiết" value="period" />
            <Tab label="Bảng tổng" value="sheet" />
          </Tabs>
          <Box sx={{ flex: { md: "none", xs: 1 }, width: { md: 160, xs: "auto" } }}><AttendanceDateField onChange={m.setDate} value={m.date} /></Box>
          <ErgButton disabled={view !== "period" || !m.students.length} onClick={m.exportExcel} startIcon={<FileDownloadIcon />} sx={{ display: { md: "inline-flex", xs: "none" } }} variant="outlined">Xuất Excel</ErgButton>
          <ErgIconButton disabled={view !== "period" || !m.students.length} label="Xuất Excel" onClick={m.exportExcel} sx={{ display: { md: "none", xs: "inline-flex" }, height: 44, width: 44 }}><FileDownloadIcon /></ErgIconButton>
        </Box>
      </Box>
      {m.unsent.map((item) => (
        <Alert
          action={
            <>
              <ErgButton color="inherit" onClick={() => m.reopenUnsent(item)} size="small" variant="outlined">Mở lại</ErgButton>
              <ErgButton color="inherit" onClick={() => setDropping(item)} size="small" variant="text">Bỏ</ErgButton>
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
        onCancel={() => setDropping(null)}
        onConfirm={() => { if (dropping) void m.discardUnsent(dropping); setDropping(null); }}
        open={dropping !== null}
        title="Bỏ điểm danh chưa gửi?"
      />
      {/* Closing it keeps what was typed: only a button drops one of the two copies. */}
      <ErgDialog
        actions={
          <>
            <ErgButton onClick={m.closeClash} variant="text">Để sau</ErgButton>
            <ErgButton onClick={() => void m.resolveClash(false)} variant="outlined">Lấy bản mới</ErgButton>
            <ErgButton onClick={() => void m.resolveClash(true)} variant="contained">Lưu bản của tôi</ErgButton>
          </>
        }
        maxWidth="xs"
        onClose={m.closeClash}
        open={m.clash !== null}
        title="Có hai bản điểm danh khác nhau"
      >
        <Typography color="text.secondary" variant="body2">Điểm danh hoặc sổ của tiết {m.clash?.periodNo} lớp {m.clash?.className} vừa được sửa ở nơi khác (máy khác hoặc người khác). Lưu bản của bạn sẽ thay bản đó. Lấy bản mới sẽ bỏ phần bạn vừa nhập.</Typography>
      </ErgDialog>
    </Box>
  );
}
