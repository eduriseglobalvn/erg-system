import { StudentDashboardMobileOverview } from "@/features/elearning/student-dashboard/components/student-dashboard-mobile-overview";
import { OverviewView } from "@/features/elearning/student-dashboard/components/student-dashboard-content-views";
import type { AssignmentFilter } from "@/features/elearning/student-dashboard/components/student-dashboard-assignments-view";
import type { DashboardSurface } from "@/features/elearning/student-dashboard/hooks/use-dashboard-surface";
import type { StudentSidebarData } from "@/features/elearning/student-dashboard/hooks/use-student-sidebar-data";
import type { DashboardCopy, StudentPageKey } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import type {
  StudentDashboardAssignment,
  StudentDashboardProfile,
  StudentTeacherAnnouncement,
} from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import type { getDiscussionOverviewPreview } from "@/features/elearning/student-dashboard/utils/discussion-overview";

export function StudentDashboardOverviewSurface({
  announcement,
  assignmentsFailed,
  assignmentsHasMore,
  assignmentsLoading,
  completedAssignments,
  copy,
  discussionPreview,
  openAssignments,
  overdueAssignments,
  practiceOpen,
  profile,
  sidebar,
  surface,
  onOpenAssignment,
  onPageChange,
}: {
  announcement: StudentTeacherAnnouncement | undefined;
  assignmentsFailed: boolean;
  assignmentsHasMore: boolean;
  assignmentsLoading: boolean;
  completedAssignments: StudentDashboardAssignment[];
  copy: DashboardCopy;
  discussionPreview: ReturnType<typeof getDiscussionOverviewPreview>;
  openAssignments: StudentDashboardAssignment[];
  overdueAssignments: StudentDashboardAssignment[];
  practiceOpen: boolean;
  profile: StudentDashboardProfile;
  sidebar: StudentSidebarData;
  surface: DashboardSurface;
  onOpenAssignment: (assignmentId: string) => void;
  onPageChange: (page: StudentPageKey, assignmentFilter?: AssignmentFilter) => void;
}) {
  if (surface === "mobile-web") {
    return (
      <StudentDashboardMobileOverview
        announcement={announcement}
        assignmentsFailed={assignmentsFailed} assignmentsHasMore={assignmentsHasMore}
        assignmentsLoading={assignmentsLoading}
        completedAssignments={completedAssignments}
        copy={copy}
        openAssignments={openAssignments}
        overdueAssignments={overdueAssignments}
        practiceOpen={practiceOpen}
        profile={profile}
        sidebar={sidebar}
        onOpenAssignment={onOpenAssignment}
        onPageChange={onPageChange}
      />
    );
  }

  return (
    <OverviewView
      announcement={announcement}
      assignmentsFailed={assignmentsFailed} assignmentsHasMore={assignmentsHasMore}
        assignmentsLoading={assignmentsLoading}
      completedAssignments={completedAssignments}
      copy={copy}
      discussionPreview={discussionPreview}
      openAssignments={openAssignments}
      overdueAssignments={overdueAssignments}
      profile={profile}
      sidebar={sidebar}
      onOpenAssignment={onOpenAssignment}
      onPageChange={onPageChange}
    />
  );
}
