import { lazy, Suspense } from "react";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";

import {
  ADMIN_LEARNING_STANDARDS_PATH,
  ADMIN_ENTERPRISE_CONNECTORS_PATH,
  LEGACY_ENTERPRISE_CONNECTORS_PATH,
  LEGACY_LEARNING_STANDARDS_PATH,
  lcmsWorkspacePaths,
} from "@/app/portal-route-registry";
import { enforcePermissionRoute, enforceWorkspaceRoute } from "@/app/router/route-guards";
import { ADMIN_CONTENT_HOME_PATH, ADMIN_CONTENT_ROUTE_PATHS, adminContentPathForSection, canonicalAdminWorkspacePath, validateQuizEditorSearch } from "@/features/lcms/admin-content/admin-content-route";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { RoutePendingSkeleton } from "@/routes/route-feedback";
import { authedRoute, HelpGuidePage, permissionStaticData, ProfileBody, rootRoute } from "@/routes/portals/route-shared";

const QuestionTypeDemoPage = lazy(() =>
  import("@/app/pages/shared/question-type-demo-page").then((module) => ({
    default: module.QuestionTypeDemoPage,
  })),
);

const routePages = () => import("@/features/lcms/admin-route-pages");
const page = (name: keyof Awaited<ReturnType<typeof routePages>>) => lazyRouteComponent(routePages, name);

const composePage = (name: "AdminNotificationComposePage" | "TeacherNotificationComposePage") =>
  lazyRouteComponent(() => import("@/app/pages/shared/notification-compose-page"), name);
const inboxPage = (name: "AdminNotificationsPage" | "AdminNotificationDetailPage" | "AdminCampaignDetailPage") =>
  lazyRouteComponent(() => import("@/app/pages/shared/notification-inbox-page"), name);
const discussionPage = lazyRouteComponent(
  () => import("@/features/elearning/discussion-moderation/components/discussion-moderation-page"),
  "AdminDiscussionModerationRoute",
);
const chatPage = lazyRouteComponent(
  () => import("@/features/elearning/chat/components/admin-chat-page"),
  "AdminChatPage",
);
const supportPage = lazyRouteComponent(
  () => import("@/features/elearning/chat/components/admin-support-page"),
  "AdminSupportPage",
);
const leaderboardPage = lazyRouteComponent(
  () => import("@/features/elearning/class-leaderboard/components/class-leaderboard-page"),
  "AdminClassLeaderboardRoute",
);
const selfPracticePage = lazyRouteComponent(
  () => import("@/features/elearning/self-practice-topics/components/self-practice-topics-page"),
  "AdminSelfPracticeTopicsRoute",
);
const lessonReportPage = lazyRouteComponent(
  () => import("@/features/class-log/reports/lesson-report-matrix-page"),
  "LessonReportMatrixPage",
);
const timekeepingPages = () => import("@/features/timekeeping/components/timekeeping-route-pages");
const timekeepingPage = (name: keyof Awaited<ReturnType<typeof timekeepingPages>>) => lazyRouteComponent(timekeepingPages, name);

const CONTENT_REDIRECTED_SEGMENTS = ["quiz-bank", "quiz-editor"];
// Redirect aliases of a renamed screen: they get no page of their own.
const RETIRED_ROLE_SEGMENTS = ["settings/roles", "settings/permissions", "setting/setting-center-role"];
const REDIRECT_ONLY_SEGMENTS = [...RETIRED_ROLE_SEGMENTS, "employees/face-detection"];

/** Component of each Admin menu entry; legacy entries without a real screen were removed (owner decision 18/11/2026). */
function adminPageFor(wPath: string) {
  if (wPath === "access") return page("AdminAccessRoute");
  if (wPath === "settings/audit-log") return page("AdminAuditLogRoute");
  if (wPath === "employees") return page("AdminEmployeesRoute");
  if (wPath === "employees/access-logs") return page("AdminEmployeeAccessLogsRoute");
  if (wPath === "employees/timekeeping") return timekeepingPage("AdminTimekeepingTodayRoute");
  if (wPath === "employees/timesheet") return timekeepingPage("AdminTimesheetRoute");
  if (wPath === "employees/teaching-hours") return timekeepingPage("AdminTeachingHoursRoute");
  if (wPath === "training/lesson-reports") return lessonReportPage;
  if (wPath === "employees/teacher-absence") return timekeepingPage("AdminTimekeepingApprovalsRoute");
  if (wPath === "employees/timekeeping-settings") return timekeepingPage("AdminTimekeepingSettingsRoute");
  if (wPath === "calendar") return page("AdminCalendarRoute");
  if (wPath === "calendar/schedule") return page("AdminCalendarScheduleRoute");
  if (wPath === "calendar/days-off") return timekeepingPage("AdminDaysOffRoute");
  if (wPath === "calendar/overview") return page("AdminCalendarOverviewRoute");
  if (wPath === "calendar/settings/travel") return page("AdminCalendarTravelRoute");
  if (wPath === "calendar/settings/periods") return page("AdminCalendarPeriodsRoute");
  if (wPath === "ui-kit") return page("AdminUiKitRoute");
  if (wPath === "notifications") return inboxPage("AdminNotificationsPage");
  if (wPath === "notifications/compose") return composePage("AdminNotificationComposePage");
  if (wPath === "discussion") return discussionPage;
  if (wPath === "support") return supportPage;
  if (wPath === "chat") return chatPage;
  if (wPath === "leaderboard") return leaderboardPage;
  if (wPath === "self-practice") return selfPracticePage;
  if (wPath === "schools" || wPath.startsWith("schools/")) return page("AdminSchoolsRoute");
  throw new Error(`Admin route /${wPath} has no page`);
}

// Pathless layout: the shell (menu, breadcrumb, quiz-import state) renders the pages below in its <Outlet />.
const adminShellRoute = createRoute({
  getParentRoute: () => authedRoute,
  id: "_adminShell",
  component: lazyRouteComponent(() => import("@/app/pages/admin/admin-page")),
});

const adminContentRoutes = ADMIN_CONTENT_ROUTE_PATHS.map((contentPath) =>
  createRoute({
    getParentRoute: () => adminShellRoute,
    path: contentPath,
    staticData: permissionStaticData(contentPath, "ADMIN"),
    // Only the quiz editor reads search: `panel=theme` opens its theme dialog (link from Giao bài).
    ...(contentPath === adminContentPathForSection("quiz-editor") ? { validateSearch: validateQuizEditorSearch } : {}),
    component: contentPath === ADMIN_CONTENT_HOME_PATH ? page("AdminContentOverviewRoute") : page("AdminContentWorkspaceRoute"),
  }),
);

const adminMenuRoutes = lcmsWorkspacePaths
  .filter((wPath) => !CONTENT_REDIRECTED_SEGMENTS.includes(wPath) && !REDIRECT_ONLY_SEGMENTS.includes(wPath))
  .map((wPath) => {
    const path = canonicalAdminWorkspacePath(`/${wPath}`);
    return createRoute({
      getParentRoute: () => adminShellRoute,
      path,
      staticData: permissionStaticData(path, "ADMIN"),
      component: adminPageFor(wPath),
    });
  });

// Edit a saved draft / scheduled campaign; the matrix row of notifications/compose covers its children.
const adminNotificationComposeEditRoute = createRoute({
  getParentRoute: () => adminShellRoute,
  path: "/admin/notifications/compose/$campaignId",
  staticData: permissionStaticData(adminPath("/notifications/compose"), "ADMIN"),
  component: composePage("AdminNotificationComposePage"),
});

// One inbox message; the matrix row of notifications covers its children (every admin reads their own inbox).
const adminNotificationDetailRoute = createRoute({
  getParentRoute: () => adminShellRoute,
  path: "/admin/notifications/$notificationId",
  staticData: permissionStaticData(adminPath("/notifications"), "ADMIN"),
  component: inboxPage("AdminNotificationDetailPage"),
});

// One campaign (KPIs, recipients); "sent/" keeps it apart from compose and $notificationId. Own matrix row: the send permission.
const adminCampaignDetailRoute = createRoute({
  getParentRoute: () => adminShellRoute,
  path: "/admin/notifications/sent/$campaignId",
  staticData: permissionStaticData(adminPath("/notifications/sent"), "ADMIN"),
  component: inboxPage("AdminCampaignDetailPage"),
});

// The read-only role screen and its older aliases became the "Vai trò" tab of the access console.
const retiredRoleRedirectRoutes = RETIRED_ROLE_SEGMENTS.map((segment) => {
  const path = canonicalAdminWorkspacePath(`/${segment}`);
  return createRoute({
    getParentRoute: () => authedRoute,
    path,
    staticData: permissionStaticData(path, "ADMIN"),
    beforeLoad: () => {
      throw redirect({ href: `${adminPath("/access")}?tab=roles`, replace: true });
    },
  });
});

// The face-detection screen became timekeeping settings.
const faceDetectionRedirectRoute = createRoute({
  getParentRoute: () => authedRoute,
  path: canonicalAdminWorkspacePath("/employees/face-detection"),
  staticData: permissionStaticData(canonicalAdminWorkspacePath("/employees/face-detection"), "ADMIN"),
  beforeLoad: () => {
    throw redirect({ href: adminPath("/employees/timekeeping-settings"), replace: true });
  },
});

const adminIntegrationRoutes = [
  [ADMIN_LEARNING_STANDARDS_PATH, "AdminLearningStandardsRoute"],
  [ADMIN_ENTERPRISE_CONNECTORS_PATH, "AdminEnterpriseConnectorsRoute"],
  ["/admin/learning-outcomes", "AdminLearningOutcomesRoute"],
] as const;

// /admin is the "Trang chủ" menu entry: schools, learners and staff from the live APIs (no sample data).
const adminIndexRoute = createRoute({
  getParentRoute: () => adminShellRoute,
  path: "/admin",
  staticData: permissionStaticData("/admin", "ADMIN"),
  component: page("AdminHomeRoute"),
});

const adminHelpRoute = createRoute({
  getParentRoute: () => adminShellRoute,
  path: "/admin/help",
  staticData: permissionStaticData("/admin/help", "ADMIN"),
  component: () => (
    <Suspense fallback={<RoutePendingSkeleton />}>
      <HelpGuidePage workspace="ADMIN" />
    </Suspense>
  ),
});

// Inside the shell, so the sidebar stays while the admin edits their profile (#408).
const adminProfileRoute = createRoute({
  getParentRoute: () => adminShellRoute,
  path: adminPath("/profile"),
  beforeLoad: ({ context, location }) => enforcePermissionRoute(context.auth, location, "account.self.read"),
  component: () => <ProfileBody embedded />,
});

// Standalone pages: same session/host guard, but not inside the Admin shell.

const questionTypesRoute = createRoute({
  getParentRoute: () => authedRoute,
  path: adminPath("/question-types"),
  staticData: permissionStaticData(adminPath("/question-types"), "ADMIN"),
  component: () => (
    <Suspense fallback={<RoutePendingSkeleton />}>
      <QuestionTypeDemoPage />
    </Suspense>
  ),
});

// Old bookmarks and menu links used /admin/<segment>; content now lives under /admin/content/<segment>.
// The old question bank page was merged into the quiz editor (now named "Ngân hàng câu hỏi"): its links land there.
const legacyAdminContentRoutes = [
  ...["resources", "quiz-bank", "quiz-editor"].map((segment) => [adminPath(`/${segment}`), adminPath(`/content/${segment}`)] as const),
  [adminPath("/questions"), adminPath("/content/quiz-editor")] as const,
  [adminPath("/content/questions"), adminPath("/content/quiz-editor")] as const,
].map(([path, target]) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path,
    beforeLoad: () => {
      throw redirect({ href: target, replace: true });
    },
  }),
);

// Legacy /integration/* aliases keep the workspace guard (the matrix has no row for them, so they stay denied).
const legacyIntegrationRoutes = [
  [LEGACY_LEARNING_STANDARDS_PATH, ADMIN_LEARNING_STANDARDS_PATH],
  [LEGACY_ENTERPRISE_CONNECTORS_PATH, ADMIN_ENTERPRISE_CONNECTORS_PATH],
].map(([legacyPath, target]) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path: legacyPath,
    beforeLoad: ({ context, location }) => {
      enforceWorkspaceRoute(context.auth, location, "ADMIN");
      throw redirect({ href: target, replace: true });
    },
  }),
);

/** Root-level legacy aliases (no workspace guard of their own, except /integration/*). */
export const adminRoutes = [...legacyAdminContentRoutes, ...legacyIntegrationRoutes];

/** Children of `_authed`: guarded once by authedBeforeLoad. */
export const adminAuthedRoutes = [
  questionTypesRoute,
  ...retiredRoleRedirectRoutes,
  faceDetectionRedirectRoute,
  adminShellRoute.addChildren([
    adminIndexRoute,
    adminHelpRoute,
    adminProfileRoute,
    ...adminContentRoutes,
    ...adminMenuRoutes,
    adminNotificationComposeEditRoute,
    adminNotificationDetailRoute,
    adminCampaignDetailRoute,
    ...adminIntegrationRoutes.map(([path, pageName]) =>
      createRoute({ getParentRoute: () => adminShellRoute, path, staticData: permissionStaticData(path, "ADMIN"), component: page(pageName) }),
    ),
  ]),
];
