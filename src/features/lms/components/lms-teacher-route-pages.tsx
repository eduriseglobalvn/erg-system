import { lazy, Suspense } from "react";
import Box from "@mui/material/Box";

import { HomeworkPanel } from "@/features/lms/components/homework-panel";
import { studentsNeedingSupport } from "@/features/lms/components/reports-panel-data";
import { ReportsPanel } from "@/features/lms/components/reports-panel";
import { useLiveRefresh } from "@/components/erg-mui/erg-live-indicator";
import { mapClassWorkspaceToStudents } from "@/features/lms/api/lms-classroom-api";
import { lmsAssignmentReadQueryKeys } from "@/features/lms/api/lms-assignment-command-query";
import {
  AssignHomeworkPage,
  ClassManagementPage,
  ExerciseBankPage,
  HomeworkProgressPage,
  LearningResourceLibraryPage,
  LmsAccountPage,
  LmsLoginLogsPage,
  OfficeExamsPage,
  ScoreSheetPanel,
  StudentGroupsPage,
  TeachingSchedulePanel,
  ClassLogPage,
} from "@/features/lms/components/lms-teacher-shell-pages";
import { knownStudentCount } from "@/features/lms/components/lms-teacher-shell-utils";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";
import { ClassScoreBoard } from "@/features/lms/components/score/class-score-board";
import { TeacherClassRoster, useTeacherClassWorkspace } from "@/features/lms/components/teacher-class-roster";
import { useLmsTeacherShellModel } from "@/features/lms/components/lms-teacher-shell-context";
import { TeacherLearningHub } from "@/features/lms/learning-hub/teacher-learning-hub";
import { LmsHomeDashboard } from "@/features/lms/components/lms-home-dashboard";
import { classroomStudents } from "@/features/lms/classroom/api/classroom-defaults";
import { RESOURCES_ENABLED } from "@/components/learning-resources/learning-resource-workspace-labels";
import { ResourcesComingSoon } from "@/components/learning-resources/resources-coming-soon";
import { LearningResourceDashboardScopeProvider } from "@/features/lms/learning-resources/hooks/use-learning-resource-dashboard-scope";
import { canNavigateToLmsPath } from "@/features/lms/navigation/lms-navigation";
import { teacherPath } from "@/platform/workspaces/workspace-paths";

const LessonReportMobileGate = lazy(() =>
  import("@/features/class-log/reports/lesson-report-mobile").then((module) => ({ default: module.LessonReportMobileGate })),
);
const PeriodAttendancePage = lazy(() =>
  import("@/features/class-log/attendance/components/period-attendance-page").then((module) => ({ default: module.PeriodAttendancePage })),
);

/** "THCS Vân Đồn · 32 học sinh": the scope line under a Teacher page title. */
const classScopeLine = (schoolName: string, selectedClass?: Parameters<typeof knownStudentCount>[0]) => {
  const count = knownStudentCount(selectedClass);
  return [schoolName, count === undefined ? "" : `${count} học sinh`].filter(Boolean).join(" · ");
};

/**
 * One component per Teacher child route. Each reads the shell state from context and owns its
 * mobile/desktop difference, so the shell itself only renders <Outlet />.
 */

export function TeacherHomeRoute() {
  const m = useLmsTeacherShellModel();
  const workspace = useTeacherClassWorkspace(m.selectedClass).data;
  return (
    <LmsHomeDashboard
      canPunch={canNavigateToLmsPath(teacherPath("/timekeeping"), m.grantedPermissions, m.deniedPermissions, m.access)}
      classes={m.selectedClassOptions}
      mobile={m.isMobile}
      onNavigate={(href) => void m.navigate({ href })}
      onOpenClassLog={() => void m.navigate({ href: teacherPath("/class-log") })}
      onOpenTimekeeping={() => void m.navigate({ href: teacherPath("/timekeeping") })}
      onClassChange={(classId) => m.handleClassChange({ target: { value: classId } })}
      onOpenNotifications={() => void m.navigate({ href: teacherPath("/notifications") })}
      onOpenProgress={() => void m.navigate({ href: teacherPath("/homework/progress") })}
      runs={m.runs}
      selectedClass={m.selectedClass}
      selectedSchoolName={m.selectedSchoolName}
      supportCount={workspace ? studentsNeedingSupport(mapClassWorkspaceToStudents(workspace, m.selectedClass)).length : null}
      teacherName={m.teacherName}
      unreadNotificationCount={m.unreadNotificationCount}
      onAssign={() => void m.navigate({ href: teacherPath("/homework/assign") })}
      onOpenHomework={() => void m.navigate({ href: teacherPath("/homework") })}
      onOpenSchedule={() => void m.navigate({ href: teacherPath("/calendar") })}
    />
  );
}

export function TeacherLearningHubRoute() {
  return <TeacherLearningHub />;
}

export function TeacherHomeworkRoute() {
  const m = useLmsTeacherShellModel();
  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100%", gap: 2, px: m.isMobile ? { xs: 1.5, sm: 2 } : { xs: 2, sm: 3 }, py: 2 }}>
      <HomeworkPanel
        selectedClass={m.selectedClass}
        runs={m.runs}
        onAssign={() => void m.navigate({ href: teacherPath("/homework/assign") })}
        onViewProgress={(runId) => void m.navigate({ href: `${teacherPath("/homework/progress")}?assignmentId=${encodeURIComponent(runId)}` })}
      />
    </Box>
  );
}

export function TeacherAssignHomeworkRoute() {
  const m = useLmsTeacherShellModel();
  return (
    <Suspense fallback={null}>
      <AssignHomeworkPage
        classes={m.selectedClassOptions.length > 0 ? m.selectedClassOptions : m.classes}
        selectedClass={m.selectedClass}
        onBack={() => void m.navigate({ href: teacherPath("/homework") })}
        onCreateAssignment={(title, subject) => m.handleLocalAssignmentCreated(title, subject, teacherPath("/homework"))}
        onSelectClass={(classId) => m.handleClassChange({ target: { value: classId } })}
      />
    </Suspense>
  );
}

export function TeacherExerciseBankRoute() {
  const m = useLmsTeacherShellModel();
  // Mobile returns to the assignment form it was opened from; desktop returns to the list.
  const back = teacherPath(m.isMobile ? "/homework/assign" : "/homework");
  return (
    <Suspense fallback={null}>
      <ExerciseBankPage
        currentClassId={m.selectedClass?.id}
        onBack={() => void m.navigate({ href: back })}
        onAssign={(exerciseTitle) => m.handleLocalAssignmentCreated(exerciseTitle, "Kho bài tập", back)}
      />
    </Suspense>
  );
}

export function TeacherOfficeExamsRoute() {
  const m = useLmsTeacherShellModel();
  return (
    <Suspense fallback={null}>
      <OfficeExamsPage classes={m.classes} selectedClassId={m.selectedClass?.id} />
    </Suspense>
  );
}

export function TeacherHomeworkProgressRoute() {
  const m = useLmsTeacherShellModel();
  // Same 767px line as HomeworkProgressPage: between 768 and 1279 the shell is "mobile" but the page is the desktop one.
  // The page puts its own TeacherPageFrame on desktop (its actions sit on the title line); the phone view has its own top bar.
  return (
    <Suspense fallback={null}>
      <HomeworkProgressPage
        frameDescription={classScopeLine(m.selectedSchoolName, m.selectedClass)}
        frameTitle={m.selectedClass ? `Tiến độ học tập · ${m.selectedClass.className}` : "Tiến độ học tập"}
        initialRunId={m.progressAssignmentId}
        onBack={() => void m.navigate({ href: teacherPath("/homework") })}
        runs={m.runs}
        selectedClass={m.selectedClass}
        students={classroomStudents.filter((student) => student.schoolId === m.selectedSchoolId)}
      />
    </Suspense>
  );
}

export function TeacherStudentGroupsRoute() {
  const m = useLmsTeacherShellModel();
  return (
    <Suspense fallback={null}>
      <StudentGroupsPage
        classes={m.classes}
        selectedClass={m.selectedClass}
        selectedSchoolName={m.selectedSchoolName}
        onBack={() => void m.navigate({ href: teacherPath("/homework") })}
      />
    </Suspense>
  );
}

export function TeacherClassManagementRoute() {
  const m = useLmsTeacherShellModel();
  return (
    <Suspense fallback={null}>
      <ClassManagementPage
        // The page keeps its own scope; a new class in the header restarts it on that class.
        key={m.selectedClass?.id}
        classes={m.classes}
        selectedClass={m.selectedClass}
        selectedSchoolName={m.selectedSchoolName}
        students={classroomStudents.filter((student) => student.schoolId === m.selectedSchoolId)}
      />
    </Suspense>
  );
}

export function TeacherAccountRoute() {
  const { navigate } = useLmsTeacherShellModel();
  return (
    <LmsAccountPage
      onLoginLogs={() => void navigate({ href: teacherPath("/account/login-logs") })}
      onSignedOut={() => void navigate({ replace: true, to: "/login" })}
    />
  );
}

export function TeacherLoginLogsRoute() {
  const { navigate } = useLmsTeacherShellModel();
  return <LmsLoginLogsPage onManageAccount={() => void navigate({ href: teacherPath("/account") })} />;
}

export function TeacherCalendarRoute() {
  const m = useLmsTeacherShellModel();
  const panel = (
    <Suspense fallback={null}>
      <TeachingSchedulePanel
        isBootstrapLoading={m.apiBacked && m.bootstrapQuery.isPending}
        selectedClass={m.selectedClass}
        teacherName={m.teacherName}
      />
    </Suspense>
  );
  return m.isMobile ? panel : <Box sx={{ boxSizing: "border-box", height: "100%", minHeight: 720, pb: 3, pt: 3, px: 4 }}>{panel}</Box>;
}

export function TeacherClassLogRoute() {
  const m = useLmsTeacherShellModel();
  return (
    <Suspense fallback={null}>
      <LessonReportMobileGate><ClassLogPage classOptions={m.selectedClassOptions.map((c) => ({ id: c.id, label: c.className }))} defaultClassId={m.selectedClass?.id ?? ""} schoolName={m.selectedSchoolName} /></LessonReportMobileGate>
    </Suspense>
  );
}

export function TeacherScoreRoute() {
  const m = useLmsTeacherShellModel();
  return (
    <TeacherPageFrame description={classScopeLine(m.selectedSchoolName, m.selectedClass)} title={m.selectedClass ? `Bảng điểm · ${m.selectedClass.className}` : "Bảng điểm"}>
      <Suspense fallback={null}>
        <TeacherClassRoster selectedClass={m.selectedClass}>
          {(students) => <ClassScoreBoard classId={m.selectedClass?.id} info={{ schoolName: m.selectedSchoolName, teacherName: m.teacherName }} manual={<ScoreSheetPanel selectedClass={m.selectedClass} selectedSchoolName={m.selectedSchoolName} students={students} />} />}
        </TeacherClassRoster>
      </Suspense>
    </TeacherPageFrame>
  );
}

export function TeacherAttendanceRoute() {
  return (
    <Suspense fallback={null}>
      <PeriodAttendancePage />
    </Suspense>
  );
}

export function TeacherResourcesRoute() {
  const { learningResourceScope } = useLmsTeacherShellModel();
  if (!RESOURCES_ENABLED) return <ResourcesComingSoon homePath={teacherPath("/home")} />;
  return (
    <LearningResourceDashboardScopeProvider value={learningResourceScope}>
      <Suspense fallback={null}>
        <LearningResourceLibraryPage />
      </Suspense>
    </LearningResourceDashboardScopeProvider>
  );
}

const REPORT_LIVE_KEYS = [lmsAssignmentReadQueryKeys.homeworkRoot, lmsAssignmentReadQueryKeys.classWorkspaceRoot] as const;

export function TeacherReportsRoute() {
  const m = useLmsTeacherShellModel();
  const updatedAt = useLiveRefresh(REPORT_LIVE_KEYS);
  return (
    <TeacherClassRoster selectedClass={m.selectedClass}>
      {(students) => (
        <ReportsPanel
          // Only the chosen school's classes, like the homework page (BUG-110).
          classes={m.selectedClassOptions.length > 0 ? m.selectedClassOptions : m.classes}
          onClassChange={(classId) => m.handleClassChange({ target: { value: classId } })}
          runs={m.runs}
          selectedClass={m.selectedClass}
          selectedSchoolName={m.selectedSchoolName}
          students={students}
          updatedAt={updatedAt}
        />
      )}
    </TeacherClassRoster>
  );
}
