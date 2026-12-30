import { lazy, Suspense, useMemo } from "react";
import Box from "@mui/material/Box";
import { Outlet } from "@tanstack/react-router";

import ErgPortalLayout from "@/components/portal/ErgPortalLayout";
import { ERG_FULL_VIEWPORT_FALLBACK } from "@/components/portal/erg-mobile-dock";
import {
  LmsHeaderClassControl,
  LmsHeaderSchoolControl,
} from "@/features/lms/components/lms-teacher-shell-presentation";
import { headerClassPickerApplies, knownStudentCount } from "@/features/lms/components/lms-teacher-shell-utils";
import { LmsTeacherShellContext } from "@/features/lms/components/lms-teacher-shell-context";
import { useLmsTeacherShellController } from "@/features/lms/components/use-lms-teacher-shell-controller";
import { LmsMobileShell } from "@/features/lms/mobile";
import { canNavigateToLmsPath } from "@/features/lms/navigation/lms-navigation";
import { PunchReminderDialog } from "@/features/timekeeping/components/punch/punch-reminder-dialog";
import { teacherPath } from "@/platform/workspaces/workspace-paths";

// Loaded on the first search.
const AllFunctionsSheet = lazy(() => import("@/components/portal/all-functions-sheet").then((module) => ({ default: module.AllFunctionsSheet })));

// Only effects, nothing to show: it stays out of the shell chunk.
const TeacherOfflineSync = lazy(() => import("@/features/lms/components/teacher-offline-sync").then((module) => ({ default: module.TeacherOfflineSync })));

/** Teacher workspace layout: owns school/class state and chrome; each page is a child route rendered in <Outlet />. */
export function LmsTeacherShell() {
  const model = useLmsTeacherShellController();
  return (
    <LmsTeacherShellContext.Provider value={model}>
      <LmsTeacherShellFrame model={model} />
      <PunchReminderDialog
        enabled={canNavigateToLmsPath(teacherPath("/timekeeping"), model.grantedPermissions, model.deniedPermissions)}
        pathname={model.pathname}
        onOpen={(hash) => void model.navigate({ href: `${teacherPath("/timekeeping")}${hash}` })}
      />
      <Suspense fallback={null}><TeacherOfflineSync /></Suspense>
    </LmsTeacherShellContext.Provider>
  );
}

function LmsTeacherShellFrame({ model }: { model: ReturnType<typeof useLmsTeacherShellController> }) {
  const mobileClasses = useMemo(
    () => model.classes.map((classroom) => ({ ...classroom, studentCount: knownStudentCount(classroom) })),
    [model.classes],
  );
  if (model.isMobile) {
    return (
      <Box sx={{ bgcolor: "background.default", display: "flex", height: "100dvh", minHeight: "100dvh", ...ERG_FULL_VIEWPORT_FALLBACK, minWidth: 0, overflow: "hidden", width: "100%" }}>
        <LmsMobileShell
          activeLabel={model.activeMobileNav.label}
          activeSection={model.activeMobileSection}
          classes={mobileClasses}
          dockItems={model.mobileDockItems}
          moreItems={model.mobileMoreItems}
          installBanner={model.activeSection !== "messages"}
          schoolName={model.selectedSchoolName}
          schools={model.schools}
          selectedClassId={model.selectedClass?.id ?? ""}
          selectedClassName={model.selectedClass?.className ?? "Lớp học"}
          selectedSchoolId={model.selectedSchoolId}
          teacherEmail={model.teacherEmail}
          teacherName={model.teacherName}
          onClassChange={(classId) => model.handleClassChange({ target: { value: classId } })}
          onNavigate={(path) => void model.navigate({ href: path })}
          onSchoolChange={model.selectSchool}
          onSignOut={model.signOut}
        >
          <Outlet />
        </LmsMobileShell>
      </Box>
    );
  }

  return (
    <ErgPortalLayout
      contentMode="flush"
      headerControls={
        <LmsHeaderSchoolControl
          schoolId={model.selectedSchoolId}
          schools={model.schools}
          onSchoolChange={model.handleSchoolChange}
        />
      }
      headerTrailingControls={
        model.selectedClassOptions.length && headerClassPickerApplies(model.pathname) ? (
          <LmsHeaderClassControl
            classes={model.selectedClassOptions}
            selectedClassId={model.selectedClass?.id ?? ""}
            onClassChange={model.handleClassChange}
          />
        ) : null
      }
      menuGroups={model.filteredMenuGroups}
      notificationCount={model.unreadNotificationCount}
      portalInfo={model.lmsPortalInfo}
      // The menu groups are already cut to what the teacher may open.
      searchSheet={(sheet) => (sheet.open ? <Suspense fallback={null}><AllFunctionsSheet menuGroups={model.filteredMenuGroups} {...sheet} /></Suspense> : null)}
    >
      <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0, bgcolor: "background.paper" }}>
        <Box
          component="main"
          sx={{ flex: 1, minHeight: 0, overflow: "auto", overflowX: "hidden" }}
        >
          <Outlet />
        </Box>
      </Box>
    </ErgPortalLayout>
  );
}
