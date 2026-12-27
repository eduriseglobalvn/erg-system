import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";

import { chatKeys, loadUnreadCount } from "@/features/elearning/chat/api/chat-api";
import { useInboxRealtime } from "@/features/elearning/chat/realtime/use-inbox-realtime";
import { logoutAccount } from "@/platform/auth/api/auth-storage";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";
import {
  assignmentRuns,
  classroomSchools,
  classroomSnapshots,
  defaultClassId,
  defaultSchoolId,
} from "@/features/lms/classroom/api/classroom-defaults";
import type { AssignmentRun } from "@/domain/school/classroom-types";
import { loadLmsTeacherHomeworkWorkspace, mapAssignmentsToRuns } from "@/features/lms/api/lms-teacher-homework-api";
import { lmsAssignmentReadQueryKeys, lmsReadPersistMeta } from "@/features/lms/api/lms-assignment-command-query";
import { loadLmsDashboardBootstrap } from "@/features/lms/infrastructure/lms-dashboard-api";
import { getCurrentAcademicYear } from "@/features/lms/learning-resources/api/teacher-resource-dashboard-api";
import { useLmsMobileBreakpoint } from "@/features/lms/mobile";
import { fetchUnreadNotificationCount, notificationQueryKeys } from "@/features/notifications/api/notification-api";
import { isScheduleNotification, resolveLmsTeacherRuns, withUnreadBadges } from "@/features/lms/components/lms-teacher-shell-utils";
import {
  LMS_MENU_GROUPS,
  lmsMobileMoreItems,
  lmsNavItems,
  resolveLmsMobileSection,
  resolveMobileTitle,
  resolveSection,
  visibleLmsDockItems,
} from "@/features/lms/components/lms-teacher-shell-config";
import { teachingCalendarQueryKeys } from "@/features/teaching-calendar/api/teaching-calendar-api";
import { canNavigateToLmsPath, filterLmsNavigation } from "@/features/lms/navigation/lms-navigation";
import { hasApiBase } from "@/lib/api-client";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { queryKeys } from "@/lib/query-keys";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { getPersistedJsonValue, setPersistedJsonValue } from "@/stores/persisted-store";

const TEACHER_SCOPE_STORAGE_KEY = "erg:lms-teacher-scope:v1";

type StoredTeacherScope = {
  schoolId?: string;
  classId?: string;
};
import { teacherPath } from "@/platform/workspaces/workspace-paths";

export function useLmsTeacherShellController() {
  const { actions, account, session } = useAuthSession("lms");
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const apiBacked = hasApiBase();
  // Teachers count as online on every page of the portal. The only mount in this portal: a second one would take over the topic.
  useInboxRealtime(apiBacked && Boolean(account?.id));
  const tenantId = session?.tenantId?.trim() || getDefaultTenantId();
  const notificationScope = useMemo(() => ({ accountId: account?.id, tenantId }), [account?.id, tenantId]);
  const pathname = location.pathname;
  const progressAssignmentId = new URLSearchParams(location.searchStr).get("assignmentId");
  const activeSection = resolveSection(pathname);
  const activeMobileSection = resolveLmsMobileSection(pathname);
  const shouldLoadHomeworkWorkspace = activeSection === "home" || activeSection === "homework";
  const initialScope = useMemo(
    () => getPersistedJsonValue<StoredTeacherScope>(TEACHER_SCOPE_STORAGE_KEY, {}),
    [],
  );
  const [requestedSchoolId, setSelectedSchoolId] = useState(initialScope.schoolId ?? "");
  const [requestedClassId, setSelectedClassId] = useState(initialScope.classId ?? "");
  const [createdRuns, setCreatedRuns] = useState<AssignmentRun[]>([]);
  const bootstrapQuery = useQuery({
    queryKey: queryKeys.lmsTeacherShell.bootstrap(tenantId, account?.id),
    queryFn: ({ signal }) => loadLmsDashboardBootstrap(signal),
    enabled: apiBacked,
    staleTime: QUERY_POLICIES.reference.staleTime,
    gcTime: QUERY_POLICIES.reference.gcTime,
    refetchOnWindowFocus: false,
  });
  const notificationUnreadQuery = useQuery({
    queryKey: notificationQueryKeys.unreadCount("lms", notificationScope),
    queryFn: ({ signal }) => fetchUnreadNotificationCount("lms", signal),
    enabled: apiBacked,
    staleTime: QUERY_POLICIES.realtime.staleTime,
    gcTime: QUERY_POLICIES.realtime.gcTime,
    refetchOnMount: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });
  // Kept up to date by useInboxRealtime above. The server sends no push while the teacher is online, so this is how they learn of a message.
  const unreadMessageCount = useQuery({
    queryKey: chatKeys.unread,
    queryFn: ({ signal }) => loadUnreadCount("lms", signal),
    enabled: apiBacked && Boolean(account?.id),
  }).data ?? 0;
  const schools = useMemo(
    () => bootstrapQuery.data?.schools.length ? bootstrapQuery.data.schools : apiBacked ? [] : classroomSchools,
    [apiBacked, bootstrapQuery.data?.schools],
  );
  const classes = useMemo(
    () => bootstrapQuery.data?.classes.length ? bootstrapQuery.data.classes : apiBacked ? [] : classroomSnapshots,
    [apiBacked, bootstrapQuery.data?.classes],
  );
  const bootstrapSelection = useMemo(() => {
    const stored = getPersistedJsonValue<StoredTeacherScope>(TEACHER_SCOPE_STORAGE_KEY, {});
    const scope = bootstrapQuery.data?.managementScope;
    const scopedSchoolId =
      stored.schoolId && schools.some((school) => school.id === stored.schoolId)
        ? stored.schoolId
        : scope?.centerId && schools.some((school) => school.id === scope.centerId)
        ? scope.centerId
        : schools[0]?.id ?? (apiBacked ? "" : defaultSchoolId);
    const classInScope =
      scope?.level === "class"
        ? classes.find((classroom) => classroom.id === scope.classId && classroom.schoolId === scopedSchoolId)
        : undefined;
    const firstClassInSchool = classes.find((classroom) => classroom.schoolId === scopedSchoolId);
    const storedClassInSchool = stored.classId && classes.some((c) => c.id === stored.classId && c.schoolId === scopedSchoolId)
      ? stored.classId
      : undefined;

    return {
      schoolId: scopedSchoolId,
      classId: storedClassInSchool ?? classInScope?.id ?? firstClassInSchool?.id ?? classes[0]?.id ?? (apiBacked ? "" : defaultClassId),
    };
  }, [apiBacked, bootstrapQuery.data?.managementScope, classes, schools]);
  const selectedSchoolId = schools.some((school) => school.id === requestedSchoolId)
    ? requestedSchoolId
    : bootstrapSelection.schoolId;
  const selectedClassOptions = useMemo(
    () => classes.filter((classroom) => classroom.schoolId === selectedSchoolId),
    [classes, selectedSchoolId],
  );
  const selectedClassId = selectedClassOptions.some((classroom) => classroom.id === requestedClassId)
    ? requestedClassId
    : selectedClassOptions.some((classroom) => classroom.id === bootstrapSelection.classId)
      ? bootstrapSelection.classId
      : selectedClassOptions[0]?.id ?? classes[0]?.id ?? (apiBacked ? "" : defaultClassId);
  // The list follows the class picked in the bar: every assignment of that class, not only this teacher's.
  const homeworkWorkspaceQuery = useQuery({
    queryKey: lmsAssignmentReadQueryKeys.homeworkWorkspace(tenantId, account?.id, selectedClassId),
    meta: lmsReadPersistMeta(tenantId, account?.id),
    queryFn: ({ signal }) => loadLmsTeacherHomeworkWorkspace({ academicClassId: selectedClassId || undefined, page: 0, size: 50, status: "active", tenantId }, signal),
    enabled: apiBacked && shouldLoadHomeworkWorkspace,
    staleTime: QUERY_POLICIES.offlineCore.staleTime,
    gcTime: QUERY_POLICIES.offlineCore.gcTime,
    refetchOnWindowFocus: false,
  });
  const workspaceRuns = useMemo(
    () =>
      homeworkWorkspaceQuery.data
        ? mapAssignmentsToRuns(homeworkWorkspaceQuery.data.assignments.items, [
            ...homeworkWorkspaceQuery.data.classOptions,
            // A class the teacher reaches through the school (no lesson or assignment yet) is only in the bar's list.
            ...classes.map((classroom) => ({ id: classroom.id, name: classroom.className })),
          ])
        : [],
    [classes, homeworkWorkspaceQuery.data],
  );
  const runs = useMemo(
    () => resolveLmsTeacherRuns({ apiBacked, createdRuns, fallbackRuns: assignmentRuns, workspaceRuns }),
    [apiBacked, createdRuns, workspaceRuns],
  );
  const selectedClass = selectedClassOptions.find((classroom) => classroom.id === selectedClassId) ?? selectedClassOptions[0];
  const selectedSchool = schools.find((school) => school.id === selectedSchoolId) ?? schools[0] ?? (apiBacked ? undefined : classroomSchools[0]);
  const selectedSchoolName = selectedSchool?.name ?? "" // no published schedule, no school: never show the tenant name as a school;
  const activeNav = lmsNavItems.find((item) => item.id === activeSection) ?? lmsNavItems[0];
  const activeMobileNav = { label: resolveMobileTitle(pathname, activeMobileSection, activeNav.label) };
  const teacherName = account?.fullName || "Lê Thị Thùy";
  const teacherEmail = account?.email || "teacher@erg.edu.vn";
  const learningResourceScope = useMemo(
    () => ({
      accountId: account?.id,
      academicYear: getCurrentAcademicYear(),
      selectedSchoolId,
      tenantId,
    }),
    [account?.id, selectedSchoolId, tenantId],
  );
  const isMobile = useLmsMobileBreakpoint();
  const unreadNotificationCount = notificationUnreadQuery.data?.unread ?? 0;
  const grantedPermissions = useMemo(
    () => bootstrapQuery.data?.permissions.grantedPermissions ?? session?.permissions ?? [],
    [bootstrapQuery.data?.permissions.grantedPermissions, session?.permissions],
  );
  const deniedPermissions = useMemo(
    () => bootstrapQuery.data?.permissions.deniedPermissions ?? session?.deniedPermissions ?? [],
    [bootstrapQuery.data?.permissions.deniedPermissions, session?.deniedPermissions],
  );
  const filteredMenuGroups = useMemo(
    () => filterLmsNavigation(LMS_MENU_GROUPS, grantedPermissions, deniedPermissions).map((group) => ({
      ...group,
      // Same unread counts as the bell and the mobile dock.
      items: withUnreadBadges(group.items, { "notifications-inbox": unreadNotificationCount, messages: unreadMessageCount }),
    })),
    [deniedPermissions, grantedPermissions, unreadMessageCount, unreadNotificationCount],
  );
  const mobileDockItems = useMemo(
    () =>
      visibleLmsDockItems((path) => canNavigateToLmsPath(path, grantedPermissions, deniedPermissions))
        // Messages open from the "Tất cả" sheet.
        .map((item) => (item.id === "inbox" ? { ...item, badgeCount: unreadNotificationCount } : item.id === "all" ? { ...item, badgeCount: unreadMessageCount, badgeNoun: "tin nhắn chưa đọc" } : item)),
    [deniedPermissions, grantedPermissions, unreadMessageCount, unreadNotificationCount],
  );
  const mobileMoreItems = useMemo(
    () => lmsMobileMoreItems
      .filter((item) => canNavigateToLmsPath(item.path, grantedPermissions, deniedPermissions))
      .map((item) => (item.path === teacherPath("/messages") && unreadMessageCount > 0 ? { ...item, badge: unreadMessageCount > 99 ? "99+" : unreadMessageCount } : item)),
    [deniedPermissions, grantedPermissions, unreadMessageCount],
  );

  useEffect(() => {
    if (!bootstrapQuery.error) return;
    console.error("Cannot load LMS teacher bootstrap", bootstrapQuery.error);
  }, [bootstrapQuery.error]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    const handleNotificationMessage = (event: MessageEvent) => {
      if (event.data?.type !== "erg:notification-push") return;

      const portal = typeof event.data.payload?.portal === "string" ? event.data.payload.portal.toLowerCase() : "lms";
      if (portal !== "lms") return;

      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.root("lms", notificationScope) });
      if (isScheduleNotification(event.data.payload)) {
        void queryClient.invalidateQueries({ queryKey: teachingCalendarQueryKeys.portalRoot("lms", tenantId) });
      }
    };

    navigator.serviceWorker.addEventListener("message", handleNotificationMessage);
    return () => navigator.serviceWorker.removeEventListener("message", handleNotificationMessage);
  }, [notificationScope, queryClient, tenantId]);

  // A deep link (e.g. "Mở lớp học" from the calendar) names its class in the URL: make the class bar follow it, once per URL.
  const urlClassId = new URLSearchParams(location.searchStr).get("classId") ?? "";
  const appliedUrlClassId = useRef("");
  useEffect(() => {
    if (!urlClassId || appliedUrlClassId.current === urlClassId) return;
    const target = classes.find((classroom) => classroom.id === urlClassId);
    if (!target) {
      // The class list is loaded and the link names a class the teacher does not teach: say so instead of silently showing another class (BUG-D-006).
      if (classes.length) {
        appliedUrlClassId.current = urlClassId;
        toast.info("Bạn không được phân công lớp trong liên kết này. Đang hiển thị lớp của bạn.");
      }
      return;
    }
    appliedUrlClassId.current = urlClassId;
    if (target.id === selectedClassId) return;
    setSelectedSchoolId(target.schoolId);
    setSelectedClassId(target.id);
    setPersistedJsonValue<StoredTeacherScope>(TEACHER_SCOPE_STORAGE_KEY, { schoolId: target.schoolId, classId: target.id });
  }, [classes, selectedClassId, urlClassId]);

  function selectSchool(schoolId: string) {
    const firstClass = classes.find((classroom) => classroom.schoolId === schoolId);
    setSelectedSchoolId(schoolId);
    const newClassId = firstClass?.id ?? classes[0]?.id ?? defaultClassId;
    setSelectedClassId(newClassId);
    setPersistedJsonValue<StoredTeacherScope>(TEACHER_SCOPE_STORAGE_KEY, {
      schoolId,
      classId: newClassId,
    });
  }

  function signOut() {
    actions.signOut();
    logoutAccount();
    void navigate({ replace: true, to: "/login" });
  }

  function handleSchoolChange(e: { target: { value: string } }) {
    selectSchool(e.target.value);
  }

  function handleClassChange(e: { target: { value: string } }) {
    const newClassId = e.target.value;
    setSelectedClassId(newClassId);
    setPersistedJsonValue<StoredTeacherScope>(TEACHER_SCOPE_STORAGE_KEY, {
      schoolId: selectedSchoolId,
      classId: newClassId,
    });
  }

  function handleLocalAssignmentCreated(title: string, subject: string, destination: string) {
    if (!apiBacked) {
      const newRun: AssignmentRun = {
        id: `assignment-${Date.now()}`,
        title,
        subjectLabel: subject,
        targetLevel: selectedClass?.className ?? "Cả lớp",
        activeClasses: 1,
        completionRate: 0,
        submittedCount: 0,
        inProgressCount: 0,
        needsReviewCount: 0,
        dueLabel: "Hạn nộp sau 7 ngày",
      };
      setCreatedRuns((current) => [newRun, ...current]);
    }
    void navigate({ href: teacherPath(destination) });
  }

  const lmsPortalInfo = {
    name: "Teacher Workspace ERG",
    plan: "",
    centerName: selectedSchoolName,
    userName: teacherName,
    userEmail: teacherEmail,
    workspaceCapabilities: session?.workspaces,
    workspacePortals: session?.portals ?? ["lms"],
  };

  return {
    requestedSchoolId,
    setSelectedSchoolId,
    requestedClassId,
    setSelectedClassId,
    createdRuns,
    setCreatedRuns,
    navigate,
    queryClient,
    apiBacked,
    tenantId,
    notificationScope,
    pathname,
    progressAssignmentId,
    activeSection,
    activeMobileSection,
    shouldLoadHomeworkWorkspace,
    bootstrapQuery,
    notificationUnreadQuery,
    homeworkWorkspaceQuery,
    schools,
    classes,
    workspaceRuns,
    runs,
    bootstrapSelection,
    selectedSchoolId,
    selectedClassOptions,
    selectedClassId,
    selectedClass,
    selectedSchool,
    selectedSchoolName,
    activeNav,
    activeMobileNav,
    teacherName,
    teacherEmail,
    learningResourceScope,
    isMobile,
    unreadNotificationCount,
    grantedPermissions,
    deniedPermissions,
    filteredMenuGroups,
    mobileDockItems,
    mobileMoreItems,
    selectSchool,
    signOut,
    handleSchoolChange,
    handleClassChange,
    handleLocalAssignmentCreated,
    lmsPortalInfo,
  };
}

export type LmsTeacherShellController = ReturnType<typeof useLmsTeacherShellController>;
