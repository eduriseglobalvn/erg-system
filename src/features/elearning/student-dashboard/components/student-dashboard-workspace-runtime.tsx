import { lazy, Suspense, useEffect, useMemo, useState, type ComponentProps } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { logoutElearningViewerSession, viewerAccountPortal } from "@/platform/auth/api/elearning-viewer-session";
import { useI18n } from "@/platform/i18n";
import { useNavigate } from "@tanstack/react-router";
import { studentPath } from "@/platform/workspaces/workspace-paths";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { StudentTabReplaced } from "@/features/elearning/student-dashboard/components/student-tab-replaced";
import { useSingleStudentTab } from "@/features/elearning/student-dashboard/hooks/use-single-student-tab";
import { initialStudentPage } from "@/features/elearning/student-dashboard/utils/initial-student-page";
import { useStudentPushRefresh } from "@/features/elearning/student-dashboard/hooks/use-student-push-refresh";
import { usePageTitle } from "@/components/seo/app-seo";
import { useStudentViewState } from "@/features/elearning/student-dashboard/hooks/use-student-view-state";
import { useStudentDashboardQuery } from "@/features/elearning/student-dashboard/hooks/use-student-dashboard-query";
import {
  createStudentDashboardLoadingProfile,
  studentDashboardQueryOptions,
} from "@/features/elearning/student-dashboard/api/student-dashboard-query";
import { markStudentAnnouncementRead as markStudentAnnouncementReadApi } from "@/features/elearning/student-dashboard/api/student-engagement-api";
import { PracticeView, StudentPracticeSession } from "@/features/elearning/student-dashboard/components/student-dashboard-practice-view";
import { ScoresView } from "@/features/elearning/student-dashboard/components/student-dashboard-scores-view";
import { StudentRankingSurface, type TierView } from "@/features/elearning/student-dashboard/components/student-ranking-surface";
import { RankMoveGate } from "@/features/elearning/student-tier/components/rank-move-dialog";
// Own chunk: the PET art sprite stays out of the dashboard bundle.
// Needs the network, so it stays out of the offline precache.
const loadDiscussionView = () => import("@/features/elearning/student-dashboard/components/student-dashboard-discussion-view").then((m) => ({ default: m.DiscussionView }));
// Opened straight on its own link, the chunk loads beside the dashboard's first request instead of after it.
const openedOnDiscussion = typeof window !== "undefined" && initialStudentPage(window.location.search) === "discussion" ? loadDiscussionView() : null;
const DiscussionView = lazy(() => openedOnDiscussion ?? loadDiscussionView());
const PetGate = lazy(() => import("@/features/elearning/student-pet/components/pet-gate"));
const PetShopPage = lazy(() => import("@/features/elearning/student-pet/components/pet-shop-page"));
import type { ShopShelf } from "@/features/elearning/student-pet/components/pet-shop-shelves";
import { useMyPetShop } from "@/features/elearning/student-pet/use-my-pet-shop";
import { useUnreadNotificationCount } from "@/features/notifications/hooks/use-unread-notification-count";
import { StudentInboxView } from "@/features/elearning/student-dashboard/components/student-inbox-view";
import { StudentBanners } from "@/features/elearning/student-dashboard/components/student-banners";
import { useStudentChat } from "@/features/elearning/chat/components/use-student-chat";
import { enCopy, viCopy } from "@/features/elearning/student-dashboard/components/student-dashboard-workspace.copy";
import { STUDENT_PAGE_TITLES, type DashboardCopy, type StudentDockPageKey, type StudentPageKey } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import { StudentWorkSwitch } from "@/features/elearning/student-dashboard/components/student-work-switch";
import { getDiscussionOverviewPreview } from "@/features/elearning/student-dashboard/utils/discussion-overview";
import { ANNOUNCEMENT_POPUP_SNOOZE_MS, getInitials, pickPriorityAssignment, refuseUnopened, writeAnnouncementPopupSnooze } from "@/features/elearning/student-dashboard/utils/student-dashboard-workspace-utils";
import { useDebouncedCallback } from "@/hooks/use-paced-callback";
import { usePacedStateBatch } from "@/hooks/use-paced-state-batch";
import { hasApiBase } from "@/lib/api-client";
import { runtimeFixturesEnabled } from "@/lib/runtime-fixtures";
import { getDefaultTenantId } from "@/lib/graphql-client";
import {
  MUI_TEXT,
  MUI_BG,
} from "@/features/elearning/student-dashboard/components/student-dashboard-workspace-styles";
import { AnnouncementToast } from "@/features/elearning/student-dashboard/components/student-dashboard-view-primitives";
import { AccountView } from "@/features/elearning/student-dashboard/components/student-account-view";
import { AnnouncementsView } from "@/features/elearning/student-dashboard/components/student-dashboard-content-views";
import { isHandedIn } from "@/features/elearning/student-dashboard/utils/assignment-board";
import { StudentAssignments, filterAssignments, owedCount, type AssignmentFilter } from "@/features/elearning/student-dashboard/components/student-dashboard-assignments-view";
import {
  StudentQuizAssignmentMissing,
  StudentQuizNotReady,
  StudentQuizSession,
} from "@/features/elearning/student-dashboard/components/student-dashboard-quiz-session";
import { StudentPreviewBanner } from "@/features/elearning/student-dashboard/components/student-preview-banner";
import { TopMenuShell } from "@/features/elearning/student-dashboard/components/student-dashboard-top-menu";
import { StudentDashboardMobileShell } from "@/features/elearning/student-dashboard/components/student-dashboard-mobile-shell";
import { StudentDashboardOverviewSurface } from "@/features/elearning/student-dashboard/components/student-dashboard-overview-surface";
import { useAnnouncementPopup } from "@/features/elearning/student-dashboard/hooks/use-announcement-popup";
import { useDashboardSurface } from "@/features/elearning/student-dashboard/hooks/use-dashboard-surface";
import { useElearningViewerAccount } from "@/features/elearning/student-dashboard/hooks/use-elearning-viewer-account";
import { useAccountStudentTheme } from "@/features/elearning/student-dashboard/hooks/use-account-student-theme";
import { useStudentSidebarData } from "@/features/elearning/student-dashboard/hooks/use-student-sidebar-data";
import { useStudentDiscussion } from "@/features/elearning/student-dashboard/hooks/use-student-discussion";

export function StudentDashboardWorkspaceRuntime() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { locale } = useI18n();
  const surface = useDashboardSurface();
  const copy: DashboardCopy = locale === "vi" ? viCopy : enCopy;
  const [tierView, setTierView] = useState<TierView | null>(null);
  // The shelf the shop opens on; only the PET's own links ask for another one than the first.
  const [shopShelf, setShopShelf] = useState<ShopShelf>("pet");
  const [practiceQuiz, setPracticeQuiz] = useState<ComponentProps<typeof StudentPracticeSession>["selection"] | null>(null);
  const [activePage, setActivePage] = useState<StudentPageKey>(() => {
    if (typeof window === "undefined") return "overview";
    return initialStudentPage(window.location.search);
  });
  const [assignmentsFilter, setAssignmentsFilter] = useState<AssignmentFilter>("todo");
  const [viewState, setViewState] = useStudentViewState();
  const [account, setAccount] = useElearningViewerAccount();
  const studentTab = useSingleStudentTab(account?.id);
  const studentTheme = useAccountStudentTheme(account?.id);
  const fixtureMode = runtimeFixturesEnabled();
  const apiEnabled = hasApiBase() && !fixtureMode;
  const tenantId = getDefaultTenantId();
  const [notificationAnchor, setNotificationAnchor] = useState<HTMLElement | null>(null);
  const [selectedAnnouncementId, setSelectedAnnouncementId] = useState<string | null>(null);
  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>([]);
  const paceStateUpdate = usePacedStateBatch();
  const scrollToAnnouncement = useDebouncedCallback((announcementId: string) => {
    document.getElementById(`student-announcement-${announcementId}`)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, 120);
  const scrollToDiscussionPost = useDebouncedCallback((threadId: string) => {
    document.getElementById(`student-discussion-post-${threadId}`)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, 120);

  const { loadMoreAssignments, query: studentDashboardQuery } = useStudentDashboardQuery({ accountId: account?.id, tenantId });
  const engagementScope = { accountId: account?.id, tenantId };
  useStudentPushRefresh(account?.id);

  const dashboardProfile = studentDashboardQuery.data?.profile ?? createStudentDashboardLoadingProfile(account);
  // Only the class XP tab inside "Rank" depends on the teacher's switch; rank and XP are always there.
  const leaderboardEnabled = dashboardProfile.leaderboardEnabled === true;
  const sidebarData = useStudentSidebarData({ accountId: account?.id, assignments: studentDashboardQuery.data?.assignments, classId: dashboardProfile.classId ?? "", leaderboardEnabled });
  // The class board names the class; the session's className is a job title («Giáo viên») for students signed in through the shared login.
  const boardClass = sidebarData.className && !/^lớp\s/i.test(sidebarData.className) ? `Lớp ${sidebarData.className}` : sidebarData.className;
  const assignments = useMemo(
    () => studentDashboardQuery.data?.assignments ?? [],
    [studentDashboardQuery.data?.assignments],
  );
  const teacherAnnouncements = useMemo(
    () => studentDashboardQuery.data?.teacherAnnouncements ?? [],
    [studentDashboardQuery.data?.teacherAnnouncements],
  );
  const discussion = useStudentDiscussion({
    apiEnabled,
    copy,
    engagementScope,
    fixtureMode,
    locale,
    profile: dashboardProfile,
    tenantId,
  });
  const announcementReadMutation = useMutation({
    mutationFn: (announcementId: string) => markStudentAnnouncementReadApi({ announcementId, tenantId }),
    onError: (_error, announcementId, context) => {
      if (!context?.wasRead) setReadAnnouncementIds((ids) => ids.filter((id) => id !== announcementId));
    },
    onMutate: (announcementId: string) => {
      const wasRead = readAnnouncementIds.includes(announcementId);
      setReadAnnouncementIds((ids) => (ids.includes(announcementId) ? ids : [...ids, announcementId]));
      return { wasRead };
    },
    onSettled: () => queryClient.invalidateQueries({
      queryKey: studentDashboardQueryOptions(engagementScope).queryKey,
    }),
  });
  const markAnnouncementReadOnServer = announcementReadMutation.mutate;

  const currentAssignment = viewState.type === "quiz"
    ? assignments.find((item) => item.id === viewState.assignmentId)
    : undefined;
  const quizRuntimePortal = account?.viewerKind === "teacher" ? "lms" : "elearning";
  const openAssignments = assignments.filter((assignment) => assignment.status !== "submitted");
  const overdueAssignments = assignments.filter((assignment) => assignment.status === "overdue");
  const completedAssignments = assignments.filter(isHandedIn);
  const priorityAssignment = pickPriorityAssignment(openAssignments) ?? assignments[0];
  const pinnedAnnouncement = teacherAnnouncements.find((announcement) => announcement.isPinned) ?? teacherAnnouncements[0];
  const latestAnnouncement = teacherAnnouncements[0];
  const { announcementPopupOpen, setAnnouncementPopupOpen } = useAnnouncementPopup(latestAnnouncement, viewState.type === "quiz");
  // The dock/menu badge is the Hộp thư inbox's own unread count (same portal and cache as StudentInboxView), not the old announcements.
  const unreadInboxCount = useUnreadNotificationCount(quizRuntimePortal, Boolean(account)) ?? 0;
  const chat = useStudentChat(apiEnabled && Boolean(viewerAccountPortal(account)), !studentTab.replaced, activePage, setActivePage, dashboardProfile.classId ?? "");
  const discussionPreview = useMemo(() => getDiscussionOverviewPreview(discussion.discussionPosts), [discussion.discussionPosts]);

  useEffect(() => {
    if (activePage !== "announcements") return;
    if (teacherAnnouncements.length === 0) return;

    if (apiEnabled) {
      teacherAnnouncements
        .filter((announcement) => !readAnnouncementIds.includes(announcement.id))
        .forEach((announcement) => markAnnouncementReadOnServer(announcement.id));
      return;
    }

    paceStateUpdate(() =>
      setReadAnnouncementIds((currentIds) => {
        const nextIds = new Set(currentIds);
        teacherAnnouncements.forEach((announcement) => nextIds.add(announcement.id));
        return Array.from(nextIds);
      }),
    );
  }, [activePage, apiEnabled, markAnnouncementReadOnServer, paceStateUpdate, readAnnouncementIds, teacherAnnouncements]);

  useEffect(() => {
    if (activePage !== "announcements" || !selectedAnnouncementId) return;
    scrollToAnnouncement.run(selectedAnnouncementId);
    return () => scrollToAnnouncement.cancel();
  }, [activePage, scrollToAnnouncement, selectedAnnouncementId]);

  useEffect(() => {
    if (activePage !== "discussion") return;
    const sharedPostId = new URLSearchParams(window.location.search).get("post");
    if (!sharedPostId) return;
    scrollToDiscussionPost.run(sharedPostId);
    return () => scrollToDiscussionPost.cancel();
  }, [activePage, scrollToDiscussionPost]);

  function openAssignment(assignmentId: string) {
    if (refuseUnopened(assignments.find((assignment) => assignment.id === assignmentId))) return;
    setViewState({ type: "quiz", assignmentId });
  }

  function handleSignIn() {
    void navigate({ href: studentPath("/") });
  }

  function openHelp() {
    void navigate({ href: studentPath("/help") });
  }

  function handleSignOut() {
    logoutElearningViewerSession();
    setAccount(null);
    void navigate({ href: studentPath("/") });
  }

  function handleDiscussionNotificationClick(threadId: string, replyId?: string) {
    setActivePage("discussion");
    setNotificationAnchor(null);
    discussion.markNotificationRead(threadId, replyId);
    scrollToDiscussionPost.run(threadId);
  }

  function markAnnouncementRead(announcementId: string) {
    if (apiEnabled) {
      if (!readAnnouncementIds.includes(announcementId)) markAnnouncementReadOnServer(announcementId);
      return;
    }
    setReadAnnouncementIds((currentIds) => (currentIds.includes(announcementId) ? currentIds : [...currentIds, announcementId]));
  }

  function openAnnouncementDetail(announcementId: string) {
    setAnnouncementPopupOpen(false);
    setSelectedAnnouncementId(announcementId);
    markAnnouncementRead(announcementId);
    setActivePage("announcements");
    setViewState({ type: "dashboard" });
  }

  function snoozeAnnouncementPopup(announcementId: string) {
    writeAnnouncementPopupSnooze(announcementId, Date.now() + ANNOUNCEMENT_POPUP_SNOOZE_MS);
    setAnnouncementPopupOpen(false);
  }

  const { pet, coins: shopCoins } = useMyPetShop(account?.id, activePage === "shop", () => setActivePage("overview"));

  const mobileDockItems = useMemo(() => [
    ...copy.navItems.flatMap((item) => [{ key: item.key as StudentDockPageKey, label: item.label }, ...(item.key === "assignments" && pet ? [{ key: "shop" as const, label: locale === "vi" ? "Cửa hàng" : "Shop" }] : [])]),
    { key: "account" as const, label: locale === "vi" ? "Hồ sơ" : "Profile", avatarInitials: getInitials(dashboardProfile.name) || undefined },
  ], [copy.navItems, dashboardProfile.name, locale, pet]);

  const backToDashboard = () => setViewState({ type: "dashboard" });
  usePageTitle(viewState.type === "quiz" || practiceQuiz ? "Làm bài" : STUDENT_PAGE_TITLES[activePage]);
  if (studentTab.replaced) return <StudentTabReplaced onUseHere={studentTab.claim} />;

  if (practiceQuiz) return <StudentPracticeSession accountId={account?.id ?? ""} copy={copy} selection={practiceQuiz} runtimePortal={quizRuntimePortal} onBack={() => setPracticeQuiz(null)} />;
  if (viewState.type === "quiz" && !currentAssignment) {
    // After a reload the list is still loading: wait for it instead of reporting the assignment missing.
    return studentDashboardQuery.isLoading ? <ContentPendingSkeleton /> : <StudentQuizAssignmentMissing onBack={backToDashboard} />;
  }

  if (viewState.type === "quiz" && currentAssignment && !currentAssignment.quizId) {
    return <StudentQuizNotReady assignment={currentAssignment} onBack={backToDashboard} />;
  }

  if (viewState.type === "quiz" && currentAssignment) {
    return <StudentQuizSession assignment={currentAssignment} copy={copy} runtimePortal={quizRuntimePortal} onBack={backToDashboard} />;
  }

  const openTierView = (view: TierView | null) => { setTierView(view); setActivePage("ranking"); setViewState({ type: "dashboard" }); };
  const handlePageChange = (page: StudentPageKey) => {
    setShopShelf("pet");
    setTierView(null);
    setActivePage(page);
    setViewState({ type: "dashboard" });
  };
  const announcementToast = latestAnnouncement ? (
    <AnnouncementToast
      announcement={latestAnnouncement} copy={copy} open={announcementPopupOpen}
      onClose={() => setAnnouncementPopupOpen(false)} onOpenDetail={openAnnouncementDetail} onSnooze={snoozeAnnouncementPopup}
    />
  ) : null;
  // Signed-in viewers only (the teacher preview included, on the same portal as its inbox).
  const dashboardViews = (
    <StudentBanners accountId={account?.id} portal={account ? quizRuntimePortal : null} petSpecies={pet?.species} urgentOnly={surface === "mobile-web" && activePage !== "overview"} onOpen={handlePageChange}>
      {surface === "mobile-web" && account ? <StudentWorkSwitch page={activePage} onPageChange={handlePageChange} /> : null}
      {studentDashboardQuery.isError ? (
        <Alert action={<Button variant="text" color="inherit" onClick={() => void studentDashboardQuery.refetch()} size="small" sx={{ minHeight: 44 }}>Thử lại</Button>} severity="error" sx={{ borderRadius: 2.5, color: "error.dark", mb: 2 }}>Không thể tải bảng học tập từ máy chủ.</Alert>
      ) : null}
      {activePage === "overview" ? (
        <StudentDashboardOverviewSurface
          announcement={pinnedAnnouncement} assignmentsFailed={studentDashboardQuery.isError && openAssignments.length === 0} assignmentsLoading={studentDashboardQuery.isLoading && openAssignments.length === 0}
          assignmentsHasMore={studentDashboardQuery.data?.assignmentsHasMore === true} completedAssignments={completedAssignments} copy={copy} discussionPreview={discussionPreview}
          openAssignments={openAssignments} overdueAssignments={overdueAssignments} practiceOpen={Boolean(account)} priorityAssignment={priorityAssignment}
          profile={boardClass ? { ...dashboardProfile, className: boardClass } : dashboardProfile} surface={surface} onOpenAssignment={openAssignment}
          onPageChange={(page, filter) => { setAssignmentsFilter(filter ?? "todo"); setActivePage(page); }}
        />
      ) : null}
      {activePage === "assignments" ? (
        <StudentAssignments
          key={assignmentsFilter} initialFilter={assignmentsFilter} assignments={assignments} copy={copy} mobile={surface === "mobile-web"} officePortal={quizRuntimePortal}
          onAskTeacher={() => handlePageChange("announcements")} onOpenAssignment={openAssignment}
          hasMore={studentDashboardQuery.data?.assignmentsHasMore === true} loading={studentDashboardQuery.isLoading} loadingMore={studentDashboardQuery.isPlaceholderData} onLoadMore={loadMoreAssignments} failed={studentDashboardQuery.isError}
        />
      ) : null}
      {activePage === "practice" && account ? <PracticeView accountId={account.id ?? ""} mobile={surface === "mobile-web"} onStart={setPracticeQuiz} /> : null}
      {activePage === "scores" ? <ScoresView assignments={assignments} failed={studentDashboardQuery.isError} hasMore={studentDashboardQuery.data?.assignmentsHasMore === true} loading={studentDashboardQuery.isLoading} loadingMore={studentDashboardQuery.isPlaceholderData} mobile={surface === "mobile-web"} profile={dashboardProfile} onLoadMore={loadMoreAssignments} onOpenAssignment={openAssignment} /> : null}
      {activePage === "discussion" ? (
        <Suspense fallback={<ContentPendingSkeleton />}>
          <DiscussionView
            copy={copy}
            chat={chat.discussion} mentionPeople={chat.mentionPeople}
            loading={discussion.discussionLoading} posts={discussion.discussionPosts}
            studentClass={sidebarData.className || dashboardProfile.className}
            viewerName={account?.name || dashboardProfile.name}
            onLoadMore={discussion.loadMoreDiscussionComments}
            onToggleFollow={discussion.toggleDiscussionFollow}
            onAddComment={discussion.addDiscussionComment}
            onCommentReaction={discussion.toggleDiscussionCommentReaction}
            onCreatePost={discussion.createDiscussionPost}
            onPostReaction={discussion.toggleDiscussionPostReaction}
          />
        </Suspense>
      ) : null}
      {chat.page}
      {activePage === "ranking" && account ? (
        <StudentRankingSurface accountId={account.id ?? ""} copy={copy} leaderboardEnabled={leaderboardEnabled} name={account.name || dashboardProfile.name} openAssignments={filterAssignments(assignments, "todo")} profile={dashboardProfile} view={tierView} onDoAssignments={() => handlePageChange("assignments")} onView={setTierView} />
      ) : null}
      {account ? <RankMoveGate accountId={account.id ?? ""} studentName={account.name || dashboardProfile.name} onViewRank={() => openTierView(null)} /> : null}
      {account?.id ? <Suspense fallback={null}><PetGate accountId={account.id} studentName={account.name || dashboardProfile.name} mobile={surface === "mobile-web"} floating={activePage !== "shop" && activePage !== "messages"} assignments={openAssignments} onDoAssignments={() => handlePageChange("assignments")} onOpenShop={(shelf) => { handlePageChange("shop"); setShopShelf(shelf ?? "pet"); }} /></Suspense> : null}
      {activePage === "shop" && account?.id && pet ? <Suspense fallback={<ContentPendingSkeleton />}><PetShopPage accountId={account.id} firstShelf={shopShelf} pet={pet} mobile={surface === "mobile-web"} onDoAssignments={() => handlePageChange("assignments")} /></Suspense> : null}
      {activePage === "announcements" ? (
        <>
          {/* Signed-in viewers only: a guest has no inbox. Same portal as the quiz runtime (teacher preview reads lms). */}
          {account ? <StudentInboxView chat={chat.unreadCount !== undefined} portal={quizRuntimePortal} assignments={assignments} onOpenAssignment={openAssignment} /> : <AnnouncementsView announcements={teacherAnnouncements} copy={copy} selectedAnnouncementId={selectedAnnouncementId} />}
        </>
      ) : null}
      {activePage === "account" ? (
        <AccountView
          account={account}
          className={boardClass} copy={copy}
          profile={dashboardProfile} sidebar={sidebarData} theme={studentTheme}
          onGamesOpen={surface === "mobile-web" && account ? () => void navigate({ href: studentPath("/games") }) : undefined}
          onHelpOpen={openHelp} onPracticeOpen={surface === "mobile-web" && account ? () => handlePageChange("practice") : undefined} onScoresOpen={surface === "mobile-web" ? () => handlePageChange("scores") : undefined} onSignIn={handleSignIn} onTierOpen={() => openTierView(null)} onSignOut={handleSignOut}
        />
      ) : null}
    </StudentBanners>
  );

  if (surface === "mobile-web") {
    return (
      <Box className="erg-student-ground" sx={{ bgcolor: MUI_BG, color: MUI_TEXT, fontFamily: "var(--font-app)", minHeight: "100vh" }}>
        {announcementToast}
        <StudentDashboardMobileShell
          activePage={activePage} announcementUnreadCount={unreadInboxCount + (chat.unreadCount ?? 0)} avatarTier={sidebarData.tier}
          dockItems={mobileDockItems} onPageChange={handlePageChange}
        >
          {/* Inside the scroll area: above the 100dvh shell it pushed the page past the viewport. */}
          <Box sx={{ pb: 2.5, pt: 2, px: 2 }}><StudentPreviewBanner inset />{dashboardViews}</Box>
        </StudentDashboardMobileShell>
      </Box>
    );
  }

  return (
    <Box sx={{ color: MUI_TEXT, fontFamily: "var(--font-app)", minHeight: "100vh" }}>
      <StudentPreviewBanner />
      {announcementToast}
      <TopMenuShell
        account={account}
        activePage={activePage}
        copy={copy}
        dashboardProfile={dashboardProfile}
        sidebarData={sidebarData}
        shopCoins={shopCoins}
        todoCount={owedCount(assignments)}
        notificationAnchor={notificationAnchor}
        notifications={discussion.discussionNotifications}
        unreadAnnouncementCount={unreadInboxCount} messageUnreadCount={chat.unreadCount}
        onAccountOpen={() => handlePageChange("account")}
        onHelpOpen={account ? openHelp : undefined}
        onTierOpen={() => openTierView(null)}
        onNotificationClose={() => setNotificationAnchor(null)}
        onNotificationClick={handleDiscussionNotificationClick}
        onNotificationOpen={(element) => setNotificationAnchor(element)}
        onPageChange={handlePageChange}
        onSignOut={handleSignOut}
      >
        {dashboardViews}
      </TopMenuShell>
    </Box>
  );
}
