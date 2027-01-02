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
import { readTeacherScope, resolveLmsTeacherRuns, saveTeacherScope } from "@/features/lms/components/lms-teacher-shell-utils";
import {
  lmsNavItems,
  resolveLmsMobileSection,
  resolveMobileTitle,
  resolveSection,
} from "@/features/lms/components/lms-teacher-shell-config";
import { useLmsTeacherNavigation } from "@/features/lms/components/use-lms-teacher-navigation";
import { useTeacherReports } from "@/features/elearning/chat/api/teacher-reports-query";
import { useLmsTeacherNotifications } from "@/features/lms/components/use-lms-teacher-notifications";
import { hasApiBase } from "@/lib/api-client";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { queryKeys } from "@/lib/query-keys";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { teacherPath } from "@/platform/workspaces/workspace-paths";

export function useLmsTeacherShellController() {
  const { actions, account, session } = useAuthSession("lms");
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const apiBacked = hasApiBase();
  // Teachers count as online on every page of the portal. The only mount in this portal: a second one would take over the topic.
  useInboxRealtime(apiBacked && Boolean(account?.id));
  const { mayRead } = useMyAccess();
  const tenantId = session?.tenantId?.trim() || getDefaultTenantId();
  const unreadNotificationCount = useLmsTeacherNotifications({ accountId: account?.id, apiBacked, tenantId });
  const pathname = location.pathname;
  const progressAssignmentId = new URLSearchParams(location.searchStr).get("assignmentId");
  const activeSection = resolveSection(pathname);
  const activeMobileSection = resolveLmsMobileSection(pathname);
  const shouldLoadHomeworkWorkspace = activeSection === "home" || activeSection === "homework" || activeSection === "reports";
  const initialScope = useMemo(() => readTeacherScope(), []);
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
  // Kept up to date by useInboxRealtime above. The server sends no push while the teacher is online, so this is how they learn of a message.
  const unreadMessageCount = useQuery({
    queryKey: chatKeys.unread,
    queryFn: ({ signal }) => loadUnreadCount("lms", signal),
    enabled: apiBacked && Boolean(account?.id) && mayRead("elearning.discussion.write_self", "elearning.discussion.moderate", "support.ticket.manage"),
  }).data ?? 0;
  // Asked after the first paint, so the menu badge never delays the first screen.
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setPainted(true), 0);
    return () => window.clearTimeout(timer);
  }, []);
  const reportCount = useTeacherReports(painted && apiBacked && Boolean(account?.id) && mayRead("elearning.discussion.moderate", "support.ticket.manage")).data?.length;
  const schools = useMemo(
    () => bootstrapQuery.data?.schools.length ? bootstrapQuery.data.schools : apiBacked ? [] : classroomSchools,
    [apiBacked, bootstrapQuery.data?.schools],
  );
  const classes = useMemo(
    () => bootstrapQuery.data?.classes.length ? bootstrapQuery.data.classes : apiBacked ? [] : classroomSnapshots,
    [apiBacked, bootstrapQuery.data?.classes],
  );
  const bootstrapSelection = useMemo(() => {
    const stored = readTeacherScope();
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
    // Until the class list is known the class is "": that request (every class of the teacher, the heaviest form) was
    // sent on each page load and thrown away as soon as the class in the bar resolved.
    enabled: apiBacked && shouldLoadHomeworkWorkspace && mayRead("lms.assignment.read") && !bootstrapQuery.isPending,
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
  // Never a person's name as the fallback: a teacher took it for someone else's account.
  const teacherName = account?.fullName || "Giáo viên";
  const teacherEmail = account?.email || "";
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
  const { access, grantedPermissions, deniedPermissions, filteredMenuGroups, mobileDockItems, mobileMoreItems } = useLmsTeacherNavigation({
    bootstrapPermissions: bootstrapQuery.data?.permissions,
    previewClassId: selectedClass?.id,
    session,
    unreadMessageCount,
    unreadNotificationCount,
    reportCount,
  });

  useEffect(() => {
    if (!bootstrapQuery.error) return;
    console.error("Cannot load LMS teacher bootstrap", bootstrapQuery.error);
  }, [bootstrapQuery.error]);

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
    saveTeacherScope(target.schoolId, target.id);
  }, [classes, selectedClassId, urlClassId]);

  function selectSchool(schoolId: string) {
    const firstClass = classes.find((classroom) => classroom.schoolId === schoolId);
    setSelectedSchoolId(schoolId);
    const newClassId = firstClass?.id ?? classes[0]?.id ?? defaultClassId;
    setSelectedClassId(newClassId);
    saveTeacherScope(schoolId, newClassId);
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
    saveTeacherScope(selectedSchoolId, newClassId);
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
    pathname,
    progressAssignmentId,
    activeSection,
    activeMobileSection,
    shouldLoadHomeworkWorkspace,
    bootstrapQuery,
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
    access,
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
