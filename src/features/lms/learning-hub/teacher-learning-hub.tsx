import type { MouseEvent, ReactNode } from "react";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import AssignmentRoundedIcon from "@mui/icons-material/AssignmentRounded";
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import DesktopWindowsRoundedIcon from "@mui/icons-material/DesktopWindowsRounded";
import Diversity3RoundedIcon from "@mui/icons-material/Diversity3Rounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import FactCheckRoundedIcon from "@mui/icons-material/FactCheckRounded";
import LibraryBooksRoundedIcon from "@mui/icons-material/LibraryBooksRounded";
import QuizRoundedIcon from "@mui/icons-material/QuizRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import LinearProgress from "@mui/material/LinearProgress";
import Typography from "@mui/material/Typography";

import { ErgCard, ErgPersonAvatar, ergCardRowSx, ergCardSx } from "@/components/erg-mui/erg-card-parts";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import type { AssignmentRun, ClassroomSnapshot } from "@/domain/school/classroom-types";
import { useLmsTeacherShellModel } from "@/features/lms/components/lms-teacher-shell-context";
import { mapClassWorkspaceToStudents } from "@/features/lms/api/lms-classroom-api";
import { useLmsClassRosters } from "@/features/lms/api/lms-class-rosters-query";
import { needsSupport } from "@/features/lms/classroom/components/class-roster-parts";
import { hasEnded } from "@/features/lms/components/run-status";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";
import { canNavigateToLmsPath } from "@/features/lms/navigation/lms-navigation";
import { hasApiBase } from "@/lib/api-client";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

type HubEntry = { icon: ReactNode; label: string; note?: string; path: string; tone: keyof typeof t.schedule.tones };

const ASSIGN_PATH = teacherPath("/homework/assign");
const SUPPORT_ROWS = 5;
const cardSx = ergCardSx;

/** Học tập tab of the teacher mobile dock: entry tiles plus the class's open activities. */
export function TeacherLearningHub() {
  // Same permission source as the dock tab that leads here.
  const { access, deniedPermissions, grantedPermissions, navigate, runs = [], selectedClass } = useLmsTeacherShellModel();
  const open = (path: string) => (event: MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void navigate({ href: path });
  };
  const may = (path: string) => canNavigateToLmsPath(path, grantedPermissions, deniedPermissions, access);
  const openRuns = runs.filter((run) => !hasEnded(run));
  const toReview = runs.reduce((sum, run) => sum + run.needsReviewCount, 0);
  const entries = ([
    { icon: <AssignmentRoundedIcon />, label: "Bài đã giao", note: `${openRuns.length} đang mở`, path: teacherPath("/homework"), tone: "blue" },
    { icon: <LibraryBooksRoundedIcon />, label: "Kho luyện tập", note: "Bài có sẵn để giao", path: teacherPath("/homework/exercise-bank"), tone: "purple" },
    { icon: <SchoolRoundedIcon />, label: "Học sinh", note: selectedClass?.studentCount ? `${selectedClass.studentCount} em` : "Danh sách lớp", path: teacherPath("/homework/class"), tone: "green" },
    { icon: <Diversity3RoundedIcon />, label: "Nhóm học sinh", note: "Giao bài theo nhóm", path: teacherPath("/homework/student-groups"), tone: "teal" },
    { icon: <FactCheckRoundedIcon />, label: "Bảng điểm", note: "Điểm từng bài", path: teacherPath("/score"), tone: "orange" },
    { icon: <BarChartRoundedIcon />, label: "Báo cáo lớp", note: "Kết quả cả lớp", path: teacherPath("/reports"), tone: "blue" },
    { icon: <DesktopWindowsRoundedIcon />, label: "Đề Office", note: "Word, Excel, PowerPoint", path: teacherPath("/homework/office-exams"), tone: "green" },
    { icon: <EmojiEventsRoundedIcon />, label: "Thi đua", note: "Rank, XP và PET", path: teacherPath("/leaderboard"), tone: "orange" },
  ] satisfies HubEntry[] as HubEntry[]).filter((entry) => may(entry.path));
  const canAssign = may(ASSIGN_PATH);
  const progressPath = teacherPath("/homework/progress");
  const canOpenProgress = may(progressPath);

  return (
    <TeacherPageFrame description={[`${openRuns.length} bài đang mở`, toReview ? `${toReview} lượt cần xem` : ""].filter(Boolean).join(" · ")} title="Học tập">
      {canAssign ? (
        <ButtonBase component="a" href={ASSIGN_PATH} onClick={open(ASSIGN_PATH)} sx={{ bgcolor: "primary.main", borderRadius: `${t.radius.control}px`, color: "primary.contrastText", gap: 1, minHeight: 52, typography: "subtitle1" }}>
          <AddRoundedIcon />Giao bài
        </ButtonBase>
      ) : null}
      {entries.length ? (
        <Box sx={{ display: "grid", gap: 1.25, gridTemplateColumns: { sm: "repeat(4, minmax(0, 1fr))", xs: "repeat(2, minmax(0, 1fr))" } }}>
          {entries.map((entry) => {
            const tone = t.schedule.tones[entry.tone];
            return (
              <ButtonBase component="a" href={entry.path} key={entry.path} onClick={open(entry.path)} sx={{ ...cardSx, alignItems: "flex-start", color: "text.primary", display: "flex", flexDirection: "column", justifyContent: "flex-start", p: 1.75, textAlign: "left" }}>
                <Box aria-hidden sx={{ bgcolor: tone.background, borderRadius: `${t.radius.control}px`, color: tone.text, display: "grid", height: 40, mb: 1.25, placeItems: "center", width: 40 }}>{entry.icon}</Box>
                <Typography component="span" variant="subtitle2">{entry.label}</Typography>
                <Typography color="text.secondary" component="span" variant="caption">{entry.note}</Typography>
              </ButtonBase>
            );
          })}
        </Box>
      ) : canAssign ? null : (
        <Typography color="text.secondary" variant="body2">Tài khoản chưa được cấp quyền cho mục Học tập.</Typography>
      )}

      <Box component="section" aria-labelledby="learning-hub-open" sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
        <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
          <Typography component="h2" id="learning-hub-open" variant="h6">Đang mở</Typography>
          <Box component="span" sx={{ bgcolor: t.statusTint.info.bg, borderRadius: `${t.radius.chip}px`, color: t.statusTint.info.color, lineHeight: "20px", minWidth: 20, px: 0.75, textAlign: "center", typography: "caption", fontWeight: "fontWeightBold" }}>{openRuns.length}</Box>
        </Box>
        {openRuns.length === 0 ? (
          <Typography color="text.secondary" variant="body2">Lớp chưa có hoạt động đang mở. Bấm “Giao bài” để bắt đầu.</Typography>
        ) : (
          openRuns.map((run) => {
            const href = `${progressPath}?assignmentId=${encodeURIComponent(run.id)}`;
            return <RunCard href={href} key={run.id} onOpen={canOpenProgress ? open(href) : undefined} run={run} />;
          })
        )}
      </Box>
      {selectedClass && may(teacherPath("/homework/class")) ? <SupportCard classroom={selectedClass} onOpen={open(teacherPath("/homework/class"))} /> : null}
    </TeacherPageFrame>
  );
}

/** Students of the class whose score is low or whose account needs attention: the same rule as the Học sinh page. */
function SupportCard({ classroom, onOpen }: { classroom: ClassroomSnapshot; onOpen: (event: MouseEvent) => void }) {
  const rosters = useLmsClassRosters([classroom.id], { enabled: hasApiBase() });
  const workspace = rosters.data?.get(classroom.id);
  const students = workspace ? mapClassWorkspaceToStudents(workspace, classroom).filter(needsSupport).sort((a, b) => a.averageScore - b.averageScore) : [];
  if (!students.length) return null;
  return (
    <ErgCard action={<Button component="a" href={teacherPath("/homework/class")} onClick={onOpen} size="small" sx={{ color: "primary.main" }} variant="text">Xem cả lớp</Button>} flush title={`Cần hỗ trợ · ${students.length}`}>
      {students.slice(0, SUPPORT_ROWS).map((student) => (
        <Box key={student.id} sx={ergCardRowSx}>
          <ErgPersonAvatar name={student.name} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography noWrap variant="subtitle2">{student.name}</Typography>
            <Typography color="text.secondary" component="p" noWrap variant="caption">{`Đã nộp ${student.completedAssignments} bài`}</Typography>
          </Box>
          {student.completedAssignments ? <ErgStatusChip dot={false} label={`TB ${Math.round(student.averageScore)}`} tone="error" /> : null}
        </Box>
      ))}
    </ErgCard>
  );
}

function RunCard({ href, onOpen, run }: { href: string; onOpen?: (event: MouseEvent) => void; run: AssignmentRun }) {
  const body = (
    <>
      <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1.5 }}>
        <Box aria-hidden sx={{ alignItems: "center", bgcolor: t.color.primarySofter, borderRadius: `${t.radius.sm}px`, color: "primary.main", display: "flex", flexShrink: 0, height: 32, justifyContent: "center", width: 32 }}>
          <QuizRoundedIcon sx={{ fontSize: t.size.iconMd }} />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle2">{run.title}</Typography>
          <Typography color="text.secondary" component="div" variant="caption">{[run.targetLevel, run.subjectLabel].filter(Boolean).join(" · ")}</Typography>
        </Box>
        {run.dueLabel ? <ErgStatusChip label={run.dueLabel} tone="warning" /> : null}
      </Box>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5, pl: 5.5 }}>
        <Box sx={{ color: "text.secondary", display: "flex", justifyContent: "space-between", typography: "caption" }}>
          <span>Đã nộp <Box component="b" sx={{ color: "text.primary", fontVariantNumeric: "tabular-nums" }}>{run.submittedCount}</Box></span>
          {run.needsReviewCount ? <span>{run.needsReviewCount} cần xem</span> : null}
        </Box>
        <LinearProgress aria-label={`Hoàn thành ${run.completionRate}%`} value={Math.min(100, Math.max(0, run.completionRate))} variant="determinate" sx={{ bgcolor: t.color.divider, borderRadius: `${t.radius.chip}px`, height: 6, "& .MuiLinearProgress-bar": { borderRadius: `${t.radius.chip}px` } }} />
      </Box>
    </>
  );
  const sx = { ...cardSx, alignItems: "stretch", display: "flex", flexDirection: "column", gap: 1, px: 2, py: 1.75, textAlign: "left" } as const;
  return onOpen ? <ButtonBase component="a" href={href} onClick={onOpen} sx={sx}>{body}</ButtonBase> : <Box sx={sx}>{body}</Box>;
}
