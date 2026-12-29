import { lazy } from "react";

export const LearningResourceLibraryPage = lazy(() =>
  import("@/features/lms/learning-resources/components/learning-resource-library-page").then((module) => ({
    default: module.LearningResourceLibraryPage,
  })),
);
export const TeachingSchedulePanel = lazy(() =>
  import("@/features/lms/components/teaching-schedule/lms-erg-calendar-workspace").then((module) => ({
    default: module.LmsErgCalendarWorkspace,
  })),
);
export const ClassLogPage = lazy(() =>
  import("@/features/class-log").then((module) => ({
    default: module.ClassLogPage,
  })),
);
export const ScoreSheetPanel = lazy(() =>
  import("@/features/lms/components/score-sheet-panel").then((module) => ({
    default: module.ScoreSheetPanel,
  })),
);
export const AttendanceSheetPanel = lazy(() =>
  import("@/features/lms/components/attendance-sheet-panel").then((module) => ({
    default: module.AttendanceSheetPanel,
  })),
);
export const AssignHomeworkPage = lazy(() =>
  import("@/features/lms/components/assign-homework-page").then((module) => ({
    default: module.AssignHomeworkPage,
  })),
);
export const ExerciseBankPage = lazy(() =>
  import("@/features/lms/components/exercise-bank-page").then((module) => ({
    default: module.ExerciseBankPage,
  })),
);
export const OfficeExamsPage = lazy(() =>
  import("@/features/lms/office-exams/components/office-exams-page").then((module) => ({
    default: module.OfficeExamsPage,
  })),
);
export const StudentGroupsPage = lazy(() =>
  import("@/features/lms/components/student-groups-page").then((module) => ({
    default: module.StudentGroupsPage,
  })),
);
export const ClassManagementPage = lazy(() =>
  import("@/features/lms/classroom/components/class-management-page").then((module) => ({
    default: module.ClassManagementPage,
  })),
);
export const HomeworkProgressPage = lazy(() =>
  import("@/features/lms/components/homework-progress-page").then((module) => ({
    default: module.HomeworkProgressPage,
  })),
);
export const LmsAccountPage = lazy(() =>
  import("@/features/lms/components/lms-account-page").then((module) => ({
    default: module.LmsAccountPage,
  })),
);
export const LmsLoginLogsPage = lazy(() =>
  import("@/features/lms/components/lms-login-logs-page").then((module) => ({
    default: module.LmsLoginLogsPage,
  })),
);
