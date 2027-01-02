import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";

import { NoelKpiStrip } from "@/components/seasonal/noel-kpi-strip";
import { NewYearStaffSlot } from "@/features/seasonal/components/new-year-staff-slot";
import { NoelScene } from "@/components/seasonal/noel-scene";
import { useNoelPhase } from "@/themes/use-noel-phase";
import type { AssignmentRun, ClassroomSnapshot } from "@/domain/school/classroom-types";
import { HomeOpenRunsCard, HomeTodoCard } from "@/features/lms/components/lms-home-cards";
import { hasEnded } from "@/features/lms/components/run-status";
import { TodayLessonsPanel } from "@/features/lms/components/lms-home-today-lessons";
import { TeacherActivityCharts } from "@/features/lms/home-activity/home-activity-panels";
import { knownStudentCount } from "@/features/lms/components/lms-teacher-shell-utils";
import { LmsHomeMobile } from "@/features/lms/components/lms-home-mobile";
import { summarizeRuns } from "@/features/lms/components/reports-panel-data";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";
import { weekdayDateVi } from "@/features/timekeeping/components/punch/punch-format";

export function LmsHomeDashboard({
  canPunch = false,
  classes = [],
  mobile = false,
  runs,
  selectedClass,
  selectedSchoolName,
  teacherName,
  supportCount,
  unreadNotificationCount,
  onAssign,
  onClassChange,
  onNavigate,
  onOpenHomework,
  onOpenNotifications,
  onOpenProgress,
  onOpenSchedule,
  onOpenTimekeeping,
}: {
  canPunch?: boolean;
  classes?: ClassroomSnapshot[];
  /** Phone layout (design N1); the desktop grid below is unchanged. */
  mobile?: boolean;
  runs: AssignmentRun[];
  selectedClass?: ClassroomSnapshot;
  selectedSchoolName: string;
  teacherName: string;
  /** Students of the selected class averaging under 50%; null until the class is loaded. */
  supportCount: number | null;
  unreadNotificationCount: number;
  onAssign: () => void;
  onClassChange?: (classId: string) => void;
  onNavigate?: (href: string) => void;
  onOpenHomework: () => void;
  onOpenNotifications?: () => void;
  onOpenProgress?: () => void;
  onOpenSchedule: () => void;
  onOpenTimekeeping?: () => void;
}) {
  const [classMenuAnchor, setClassMenuAnchor] = useState<HTMLElement | null>(null);
  const today = weekdayDateVi(new Date());
  const noelNow = useNoelPhase();
  const openProgress = onOpenProgress ?? onOpenHomework;
  const openRuns = runs.filter((run) => !hasEnded(run));
  // Every run, not just the open ones; same helper as the report, so both pages show one number.
  const completionAverage = summarizeRuns(runs).average;

  if (mobile && onNavigate) {
    return (
      <LmsHomeMobile
        canPunch={canPunch}
        runs={openRuns}
        supportCount={supportCount}
        unreadCount={unreadNotificationCount}
        average={completionAverage}
        classLabel={selectedClass?.className}
        noSchool={!selectedSchoolName}
        onOpenNotifications={onOpenNotifications}
        teacherName={teacherName}
        onAssign={onAssign}
        onNavigate={onNavigate}
        onOpenHomework={onOpenHomework}
        onOpenProgress={openProgress}
        onOpenSchedule={onOpenSchedule}
        onOpenTimekeeping={onOpenTimekeeping ?? onOpenSchedule}
      />
    );
  }

  const classLabel = selectedClass?.className;
  const scope = [today, selectedSchoolName, classLabel ?? "Chưa chọn lớp", knownStudentCount(selectedClass) === undefined ? "" : `${knownStudentCount(selectedClass)} học sinh`].filter(Boolean).join(" · ");

  return (
    <TeacherPageFrame
      actions={
        <>
          {!selectedClass && onClassChange ? (
            <>
              <Button disabled={classes.length === 0} onClick={(event) => setClassMenuAnchor(event.currentTarget)} variant="outlined">
                Chọn lớp
              </Button>
              <Menu anchorEl={classMenuAnchor} open={Boolean(classMenuAnchor)} onClose={() => setClassMenuAnchor(null)}>
                {classes.map((classroom) => (
                  <MenuItem
                    key={classroom.id}
                    onClick={() => {
                      setClassMenuAnchor(null);
                      onClassChange(classroom.id);
                    }}
                    sx={{ minHeight: 44 }}
                  >
                    {classroom.className}
                  </MenuItem>
                ))}
              </Menu>
            </>
          ) : null}
          <Button onClick={onOpenSchedule} startIcon={<CalendarMonthRoundedIcon />} variant="outlined">Xem lịch dạy</Button>
          <Button onClick={onAssign} startIcon={<AddRoundedIcon />} variant="outlined">Giao bài</Button>
        </>
      }
      description={scope}
      title="Hôm nay"
    >
      {noelNow ? <NoelScene phase={noelNow} /> : <NewYearStaffSlot portal="lms" />}
      {noelNow ? (
        <NoelKpiStrip
          items={[
            { label: "Bài đang mở", onClick: onOpenHomework, value: openRuns.length },
            { label: "Hoàn thành trung bình", onClick: openProgress, value: completionAverage === null ? null : `${completionAverage}%` },
            { label: "Học sinh cần hỗ trợ", onClick: openProgress, value: supportCount },
            { label: "Tin chưa đọc", onClick: onOpenNotifications, value: unreadNotificationCount },
          ]}
        />
      ) : null}
      <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 360px" } }}>
        <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
          <TodayLessonsPanel noSchool={!selectedSchoolName} onOpenSchedule={onOpenSchedule} />
          <TeacherActivityCharts />
        </Box>
        <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
          <HomeTodoCard onOpenHomework={onOpenHomework} onOpenNotifications={onOpenNotifications} onOpenSupport={openProgress} runs={openRuns} supportCount={supportCount} unreadCount={unreadNotificationCount} />
          <HomeOpenRunsCard average={completionAverage} classLabel={classLabel} onAssign={onAssign} onOpenHomework={onOpenHomework} onOpenRun={onNavigate} runs={openRuns} />
        </Box>
      </Box>
    </TeacherPageFrame>
  );
}
