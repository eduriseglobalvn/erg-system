"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import ErgPortalLayout from "@/components/portal/ErgPortalLayout";
import { hasApiBase } from "@/lib/api-client";
import { AUTH_BYPASS_ENABLED } from "@/platform/auth/config/auth-bypass";
import { useMyAccessAnswer } from "@/platform/auth/access/my-access";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";
import { logoutAccount } from "@/platform/auth/api/auth-storage";
import { logoutStudentSession } from "@/platform/auth/api/student-auth-storage";
import { Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import type { QuestionBankQuestion } from "@/features/question-bank/types/question-bank-types";
import {
  createQuizFromBankQuestions as runCreateQuizFromBankQuestions,
  type CreateQuizFromBankOptions,
} from "@/features/lcms/create-quiz-from-bank";
import {
  useCreateQuizEditorQuizMutation,
  useSaveQuizEditorDraftMutation,
} from "@/features/lcms/quiz/quiz-editor/api/quiz-editor-query";
import { ADMIN_MENU_GROUPS } from "@/features/lcms/admin-content/admin-content-menu";
import {
  adminContentPathForSection,
  canonicalAdminWorkspacePath,
  legacyAdminWorkspacePath,
} from "@/features/lcms/admin-content/admin-content-route";
import { usePendingApprovalCount } from "@/features/timekeeping/api/timekeeping-query";
import { useStaffReports } from "@/features/elearning/chat/api/staff-moderation-query";
import { withChatReportBadge, withNotificationBadge, withTimekeepingMenuState } from "@/features/lcms/admin-menu";
import { filterAdminMenuGroups } from "@/features/lcms/admin-mobile-dock-config";
import { useUnconfirmedTeachersCount } from "@/features/timekeeping/teaching/api/teaching-hours-query";
import { todayInput } from "@/domain/formatters/format-date";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { useUnreadNotificationCount } from "@/features/notifications/hooks/use-unread-notification-count";
import { AdminAllFunctionsSheet } from "@/features/lcms/admin-all-functions-sheet";
import {
  canNavigateToAdminPath,
  resolveAdminMobileSection,
  visibleAdminDockItems,
} from "@/features/lcms/admin-mobile-dock-config";
import { AdminShellContext, type AdminShellModel } from "@/features/lcms/admin-shell-context";
import {
  createClientIdempotencyKey,
  FLAT_MENU_ITEMS,
  resolveActiveMenuItem,
  toDashboardLeaf,
} from "@/features/lcms/admin-portal-shell-helpers";

const BYPASS_PERMISSIONS = ["*"];
const PRESERVED_WORKSPACE_VARIANTS = new Set(["quiz-bank", "quiz-editor", "admin-internal-docs"]);

export default function AdminErgPortalShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const adminAuth = useAuthSession("lcms");
  const teacherAuth = useAuthSession("lms");
  const account = adminAuth.account ?? teacherAuth.account;
  const session = adminAuth.session ?? teacherAuth.session;
  const [pendingQuestionImports, setPendingQuestionImports] = useState<QuestionBankQuestion[]>([]);
  const createQuizMutation = useCreateQuizEditorQuizMutation();
  const saveDraftMutation = useSaveQuizEditorDraftMutation();

  const pathname = canonicalAdminWorkspacePath(location.pathname || "/");
  const legacyPathname = legacyAdminWorkspacePath(pathname);
  const quizEditorQuizId = useMemo(() => {
    const value = new URLSearchParams(location.searchStr).get("quizId")?.trim();
    return value || null;
  }, [location.searchStr]);
  const quizEditorThemeRequested = new URLSearchParams(location.searchStr).get("panel") === "theme";
  const activeItem = useMemo(() => resolveActiveMenuItem(pathname), [pathname]);
  const activeLeaf = useMemo(() => (activeItem ? toDashboardLeaf(activeItem) : null), [activeItem]);
  const isPreservedWorkspace = Boolean(
    activeLeaf?.variant && PRESERVED_WORKSPACE_VARIANTS.has(activeLeaf.variant),
  );
  const isSchoolManagement = legacyPathname === "/schools" || legacyPathname.startsWith("/schools/");
  const tenantId = session?.tenantId ?? import.meta.env.VITE_TENANT_ID ?? "erg";

  const portalInfo = useMemo(
    () => ({
      name: "Admin",
      plan: "ADVANCED",
      centerName: "ERG Education",
      userName: account?.fullName || account?.email?.split("@")[0] || "ERG Super Admin",
      userEmail: account?.email || "",
      workspaceCapabilities: session?.workspaces,
      workspacePortals: session?.portals ?? ["lcms"],
    }),
    [account, session?.portals, session?.workspaces],
  );

  // Dev bypass grants every permission but routes that do not exist yet stay hidden.
  const granted = AUTH_BYPASS_ENABLED ? BYPASS_PERMISSIONS : session?.permissions;
  const deniedPermissions = session?.deniedPermissions;
  const access = useMyAccessAnswer();
  const canAccess = useCallback((path: string) => canNavigateToAdminPath(path, granted, deniedPermissions, access), [access, granted, deniedPermissions]);
  const canApprove = canAccess(adminPath("/employees/teacher-absence"));
  const pendingApprovals = usePendingApprovalCount(canApprove && !AUTH_BYPASS_ENABLED && hasApiBase()).data;
  // The page opens for readers; the month sheet behind the badge is for approvers.
  const canSeeTeachingHours = canApprove && canAccess(adminPath("/employees/teaching-hours"));
  const unconfirmedTeachers = useUnconfirmedTeachersCount(todayInput(), canSeeTeachingHours && !AUTH_BYPASS_ENABLED && hasApiBase()).data;
  const chatReports = useStaffReports(60_000, canAccess(adminPath("/chat")) && !AUTH_BYPASS_ENABLED && hasApiBase()).data?.length;
  // Same cache key as the header bell (admin inbox = lcms), so this adds no request.
  const unreadNotifications = useUnreadNotificationCount("lcms", !AUTH_BYPASS_ENABLED && hasApiBase());
  // Requests wait on top of the inbox, so its number counts them with the unread messages.
  const inboxCount = (unreadNotifications ?? 0) + (pendingApprovals ?? 0);
  const menuGroups = useMemo(
    // Same pruning as the mobile sheet: an item the role cannot open is not listed (BUG-X-002).
    () =>
      withChatReportBadge(
        withNotificationBadge(
          withTimekeepingMenuState(filterAdminMenuGroups(ADMIN_MENU_GROUPS, canAccess), canAccess, pendingApprovals, unconfirmedTeachers),
          inboxCount,
        ),
        chatReports,
      ),
    [canAccess, chatReports, inboxCount, pendingApprovals, unconfirmedTeachers],
  );

  const { mobileDock, searchSheet } = useMemo(() => {
    const items = visibleAdminDockItems(canAccess).map((item) => {
      if (item.id === "inbox") return { ...item, badgeCount: inboxCount, badgeNoun: "mục mới" };
      if (item.id === "timekeeping") return { ...item, badgeCount: pendingApprovals, badgeNoun: "đơn chờ duyệt" };
      return item;
    });
    const dockPaths = items.filter((item) => !item.opensSheet).map((item) => item.path);
    const renderAll = (sheet: { open: boolean; onClose: () => void; onNavigate: (path: string) => void }, hidden?: string[]) => (
        <AdminAllFunctionsSheet
          dockPaths={hidden}
          account={{ email: portalInfo.userEmail, name: portalInfo.userName }}
          canAccess={canAccess}
          menuGroups={menuGroups}
          onSignOut={() => {
            logoutStudentSession();
            logoutAccount();
            window.location.reload();
          }}
          workspaces={[
            { active: true, label: "Admin", path: adminPath("/") },
            ...(session?.workspaces?.includes("TEACHER") ? [{ label: "Giáo viên", path: "/teacher", shortLabel: "GV" }] : []),
            ...(session?.workspaces?.includes("STUDENT") ? [{ label: "Học sinh", path: "/student", shortLabel: "HS" }] : []),
          ]}
          {...sheet}
        />
    );
    return {
      searchSheet: renderAll,
      mobileDock: {
        ariaLabel: "Điều hướng admin",
        activeId: resolveAdminMobileSection(pathname),
        hideAt: "xl" as const,
        items,
        renderSheet: (sheet: Parameters<typeof renderAll>[0]) => renderAll(sheet, dockPaths),
      },
    };
  }, [canAccess, menuGroups, pathname, pendingApprovals, portalInfo.userEmail, portalInfo.userName, session?.workspaces, inboxCount]);

  function openLeaf(leafId: string) {
    if (leafId === "admin-learning-structure") {
      void navigate({ href: adminContentPathForSection("structure") });
      return;
    }

    if (leafId === "admin-learning-resources" || leafId === "admin-learning-resource-list") {
      void navigate({ href: adminContentPathForSection("resources") });
      return;
    }

    const target = FLAT_MENU_ITEMS.find((item) => item.id === leafId || item.variant === leafId);
    void navigate({ href: target?.path ?? "/admin" });
  }

  async function createQuizFromBankQuestions(questions: QuestionBankQuestion[], options?: CreateQuizFromBankOptions) {
    await runCreateQuizFromBankQuestions(questions, {
      createIdempotencyKey: createClientIdempotencyKey,
      createQuiz: createQuizMutation.mutateAsync,
      hasApiBase,
      navigate: (path) => void navigate({ href: canonicalAdminWorkspacePath(path) }),
      saveDraft: saveDraftMutation.mutateAsync,
      setPendingQuestionImports,
      toastError: toast.error,
      toastSuccess: toast.success,
    }, options);
  }

  const model: AdminShellModel = {
    activeItem,
    activeLeaf,
    canAccess,
    isPreservedWorkspace,
    legacyPathname,
    pendingQuestionImports,
    quizEditorQuizId,
    quizEditorThemeRequested,
    tenantId,
    onClearQuestionImports: () => setPendingQuestionImports([]),
    onCreateQuizFromBank: (questions, options) => void createQuizFromBankQuestions(questions, options),
    onOpenLeaf: openLeaf,
  };

  return (
    <ErgPortalLayout
      contentMode={isPreservedWorkspace || isSchoolManagement ? "flush" : "padded"}
      hideHeaderIdentity
      menuGroups={menuGroups}
      mobileDock={mobileDock}
      searchSheet={searchSheet}
      portalInfo={portalInfo}
    >
      <AdminShellContext.Provider value={model}>
        <Outlet />
      </AdminShellContext.Provider>
    </ErgPortalLayout>
  );
}

export const LcmsErgPortalShell = AdminErgPortalShell;