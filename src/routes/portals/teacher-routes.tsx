import { lazy, Suspense } from "react";
import { createRoute, lazyRouteComponent, Navigate } from "@tanstack/react-router";

import { lmsPaths } from "@/app/portal-route-registry";
import { enforcePermissionRoute } from "@/app/router/route-guards";
import { AssignQuizThemeSlotProvider } from "@/features/lms/components/assign-quiz-theme-slot";
import type { GameType } from "@/features/games/game-types";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import {
  authedRoute,
  DesktopReleasePage,
  HelpGuidePage,
  LearningOutcomesPage,
  permissionStaticData,
  PortableExamPage,
  ProfileBody,
} from "@/routes/portals/route-shared";

const CreateRoomPage = lazy(() => import("@/features/games/teacher/create-room-page").then((module) => ({ default: module.CreateRoomPage })));
const TeacherGamePracticePage = lazy(() => import("@/app/pages/teacher/teacher-game-practice-page"));
const TeacherGameRoomPage = lazy(() => import("@/app/pages/teacher/teacher-game-room-page").then((module) => ({ default: module.TeacherGameRoomPage })));

type LmsPath = (typeof lmsPaths)[number];

const routePages = () => import("@/features/lms/components/lms-teacher-route-pages");
const page = (name: keyof Awaited<ReturnType<typeof routePages>>) => lazyRouteComponent(routePages, name);
const composePage = lazyRouteComponent(() => import("@/app/pages/shared/notification-compose-page"), "TeacherNotificationComposePage");
const inboxPage = (name: "TeacherNotificationsPage" | "TeacherNotificationDetailPage" | "TeacherCampaignDetailPage") =>
  lazyRouteComponent(() => import("@/app/pages/shared/notification-inbox-page"), name);

const AssignThemeRow = lazy(() =>
  import("@/features/lcms/quiz/quiz-theme/assign-theme-row").then((module) => ({ default: module.AssignThemeRow })),
);
const renderAssignThemeRow = (quizId: string) => (
  <Suspense fallback={null}>
    <AssignThemeRow quizId={quizId} />
  </Suspense>
);
const TeacherAssignHomeworkRoute = page("TeacherAssignHomeworkRoute");
// lms may not import lcms: the quiz theme row (lcms) reaches the assign form through its slot.
const TeacherAssignHomeworkWithTheme = () => (
  <AssignQuizThemeSlotProvider value={renderAssignThemeRow}>
    <TeacherAssignHomeworkRoute />
  </AssignQuizThemeSlotProvider>
);
const discussionPage = lazyRouteComponent(
  () => import("@/features/elearning/discussion-moderation/components/discussion-moderation-page"),
  "TeacherDiscussionModerationRoute",
);
const messagesPage = lazyRouteComponent(
  () => import("@/features/elearning/chat/components/teacher-messages-page"),
  "TeacherMessagesPage",
);
const reportedMessagesPage = lazyRouteComponent(
  () => import("@/features/elearning/chat/components/teacher-reports-page"),
  "TeacherReportsPage",
);
const leaderboardPage = lazyRouteComponent(
  () => import("@/features/elearning/class-leaderboard/components/class-leaderboard-page"),
  "TeacherClassLeaderboardRoute",
);
const timekeepingPages = () => import("@/features/timekeeping/components/timekeeping-route-pages");
const timekeepingPage = (name: keyof Awaited<ReturnType<typeof timekeepingPages>>) => lazyRouteComponent(timekeepingPages, name);

/** One child route per Teacher page; adding a path to `lmsPaths` fails type-checking until it has a page. */
const TEACHER_PAGES: Record<LmsPath, ReturnType<typeof page>> = {
  home: page("TeacherHomeRoute"),
  dashboard: page("TeacherHomeRoute"),
  homework: page("TeacherHomeworkRoute"),
  "homework/assign": TeacherAssignHomeworkWithTheme,
  "homework/exercise-bank": page("TeacherExerciseBankRoute"),
  "homework/office-exams": page("TeacherOfficeExamsRoute"),
  "homework/progress": page("TeacherHomeworkProgressRoute"),
  "homework/class": page("TeacherClassManagementRoute"),
  "homework/student-groups": page("TeacherStudentGroupsRoute"),
  learning: page("TeacherLearningHubRoute"),
  notifications: inboxPage("TeacherNotificationsPage"),
  "notifications/compose": composePage,
  account: page("TeacherAccountRoute"),
  "account/login-logs": page("TeacherLoginLogsRoute"),
  score: page("TeacherScoreRoute"),
  attendance: page("TeacherAttendanceRoute"),
  calendar: page("TeacherCalendarRoute"),
  "class-log": page("TeacherClassLogRoute"),
  resources: page("TeacherResourcesRoute"),
  reports: page("TeacherReportsRoute"),
  discussion: discussionPage,
  messages: messagesPage,
  "reported-messages": reportedMessagesPage,
  leaderboard: leaderboardPage,
  // Now a tab of Thi đua; old links keep working.
  "xp-detail": () => <Navigate to={`${teacherPath("/leaderboard")}?view=detail` as string} replace />,
  timekeeping: timekeepingPage("TeacherTimekeepingHomeRoute"),
  "timekeeping/punch": timekeepingPage("TeacherTimekeepingPunchRoute"),
  "timekeeping/timesheet": timekeepingPage("TeacherTimekeepingTimesheetRoute"),
  "timekeeping/requests": timekeepingPage("TeacherTimekeepingRequestsRoute"),
};

// Pathless layout: the shell (school/class state, chrome) renders the pages below in its <Outlet />.
const teacherShellRoute = createRoute({
  getParentRoute: () => authedRoute,
  id: "_teacherShell",
  component: lazyRouteComponent(() => import("@/app/pages/teacher/teacher-page")),
});

const teacherIndexRoute = createRoute({
  getParentRoute: () => teacherShellRoute,
  path: "/teacher",
  staticData: permissionStaticData("/teacher", "TEACHER"),
  component: TEACHER_PAGES.home,
});

const teacherPageRoutes = lmsPaths.map((lPath) =>
  createRoute({
    getParentRoute: () => teacherShellRoute,
    path: teacherPath(`/${lPath}`),
    staticData: permissionStaticData(teacherPath(`/${lPath}`), "TEACHER"),
    component: TEACHER_PAGES[lPath],
  }),
);

// Classroom games (wayground/HOP_DONG_API.md). The list lives in the shell; creating and running a room are full-screen.
const teacherGamesRoute = createRoute({
  getParentRoute: () => teacherShellRoute,
  path: "/teacher/games",
  staticData: permissionStaticData("/teacher/games", "TEACHER"),
  component: lazyRouteComponent(() => import("@/features/games/teacher/games-page"), "TeacherGamesPage"),
});

function TeacherGameCreate() {
  const { quizId, classId, game } = teacherGameCreateRoute.useSearch();
  return <Suspense fallback={null}><CreateRoomPage quizId={quizId} classId={classId} game={game} /></Suspense>;
}

const GAME_TYPES: readonly GameType[] = ["HACK", "CLIMB", "SWING", "TOWN", "DIG", "POP", "SEA"];

const teacherGameCreateRoute = createRoute({
  getParentRoute: () => authedRoute,
  path: "/teacher/games/new",
  staticData: permissionStaticData("/teacher/games", "TEACHER"),
  validateSearch: (search: Record<string, unknown>): { quizId?: string; classId?: string; game?: GameType } => ({
    ...(typeof search.quizId === "string" && search.quizId ? { quizId: search.quizId } : {}),
    ...(typeof search.classId === "string" && search.classId ? { classId: search.classId } : {}),
    ...(GAME_TYPES.includes(search.game as GameType) ? { game: search.game as GameType } : {}),
  }),
  component: TeacherGameCreate,
});

function TeacherGameRoom() {
  const { roomId } = teacherGameRoomRoute.useParams();
  return <Suspense fallback={null}><TeacherGameRoomPage roomId={roomId} /></Suspense>;
}

const teacherGameRoomRoute = createRoute({
  getParentRoute: () => authedRoute,
  path: "/teacher/games/$roomId",
  staticData: permissionStaticData("/teacher/games", "TEACHER"),
  component: TeacherGameRoom,
});

function TeacherGamePractice() {
  const params = teacherGamePracticeRoute.useParams();
  const game = GAME_TYPES.find((type) => type === params.game);
  return game ? <Suspense fallback={null}><TeacherGamePracticePage game={game} /></Suspense> : <Navigate to="/teacher/games" replace />;
}

// The teacher plays a game alone, to get to know it.
const teacherGamePracticeRoute = createRoute({
  getParentRoute: () => authedRoute,
  path: "/teacher/games/practice/$game",
  staticData: permissionStaticData("/teacher/games", "TEACHER"),
  component: TeacherGamePractice,
});

const teacherNotificationDetailRoute = createRoute({
  getParentRoute: () => teacherShellRoute,
  path: "/teacher/notifications/$notificationId",
  staticData: permissionStaticData(teacherPath("/notifications"), "TEACHER"),
  component: inboxPage("TeacherNotificationDetailPage"),
});

// One of the teacher's own campaigns (KPIs, recipients); needs the send permission (matrix row notifications/sent).
const teacherCampaignDetailRoute = createRoute({
  getParentRoute: () => teacherShellRoute,
  path: "/teacher/notifications/sent/$campaignId",
  staticData: permissionStaticData(teacherPath("/notifications/sent"), "TEACHER"),
  component: inboxPage("TeacherCampaignDetailPage"),
});

const teacherNotificationComposeEditRoute = createRoute({
  getParentRoute: () => teacherShellRoute,
  path: "/teacher/notifications/compose/$campaignId",
  staticData: permissionStaticData(teacherPath("/notifications/compose"), "TEACHER"),
  component: composePage,
});

const teacherHelpRoute = createRoute({
  getParentRoute: () => teacherShellRoute,
  path: "/teacher/help",
  staticData: permissionStaticData("/teacher/help", "TEACHER"),
  component: () => <HelpGuidePage workspace="TEACHER" />,
});

// Standalone pages: same session/host guard, but not inside the Teacher shell.
const teacherProfileRoute = createRoute({
  getParentRoute: () => authedRoute,
  path: teacherPath("/profile"),
  beforeLoad: ({ context, location }) => enforcePermissionRoute(context.auth, location, "account.self.read"),
  component: ProfileBody,
});

const teacherPortableExamRoute = createRoute({
  getParentRoute: () => authedRoute,
  path: "/teacher/exams/portable",
  staticData: permissionStaticData("/teacher/exams/portable", "TEACHER"),
  component: () => <PortableExamPage workspace="TEACHER" />,
});

const teacherDesktopReleaseRoute = createRoute({
  getParentRoute: () => authedRoute,
  path: "/teacher/downloads/desktop",
  staticData: permissionStaticData("/teacher/downloads/desktop", "TEACHER"),
  component: () => <DesktopReleasePage workspace="TEACHER" />,
});

const learningOutcomesTeacherRoute = createRoute({
  getParentRoute: () => authedRoute,
  path: "/teacher/learning-outcomes",
  staticData: permissionStaticData("/teacher/learning-outcomes", "TEACHER"),
  component: () => <LearningOutcomesPage workspace="TEACHER" />,
});

export const teacherRoutes = [
  teacherShellRoute.addChildren([teacherIndexRoute, ...teacherPageRoutes, teacherGamesRoute, teacherNotificationDetailRoute, teacherCampaignDetailRoute, teacherNotificationComposeEditRoute, teacherHelpRoute]),
  teacherProfileRoute,
  teacherPortableExamRoute,
  teacherDesktopReleaseRoute,
  teacherGameCreateRoute,
  teacherGameRoomRoute,
  teacherGamePracticeRoute,
  learningOutcomesTeacherRoute,
];
