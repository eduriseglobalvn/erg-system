import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { useNoelPhase } from "@/themes/use-noel-phase";
import { useNewYearPhase } from "@/themes/use-new-year-phase";
import { boardCardSx } from "@/features/elearning/student-dashboard/components/student-assignment-parts";
import { FocusCard, TodoPhoneRow } from "@/features/elearning/student-dashboard/components/student-assignment-todo";
import type { AssignmentFilter } from "@/features/elearning/student-dashboard/components/student-dashboard-assignments-view";
import { StudentNewYearGoalSlot, StudentNewYearSlot } from "@/features/elearning/student-dashboard/components/student-new-year-slot";
import { NoelGreeting, StudentNoelTrain } from "@/features/elearning/student-dashboard/components/student-noel-train";
import { StudentProgressCards } from "@/features/elearning/student-dashboard/components/student-progress-cards";
import { StudentPracticeCard } from "@/features/elearning/student-dashboard/components/student-work-switch";
import type { StudentSidebarData } from "@/features/elearning/student-dashboard/hooks/use-student-sidebar-data";
import type { DashboardCopy, StudentPageKey } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import type {
  StudentDashboardAssignment,
  StudentDashboardProfile,
  StudentTeacherAnnouncement,
} from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { overviewWork, seasonHomework, todoHeadline } from "@/features/elearning/student-dashboard/utils/assignment-board";
import { useServerNow } from "@/lib/server-clock";

const clampSx = { display: "-webkit-box", overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: 2 } as const;
const topLine = { borderColor: "divider", borderTopStyle: "solid", borderTopWidth: 1 } as const;
/** As many as fit under the card on a first screen; the rest are one tap away. */
const ROWS = 4;

/** Phone overview: the one thing to do next, the rest of the work (Kiểm tra first), then streak, rank and the other ways in. */
export function StudentDashboardMobileOverview({
  announcement,
  assignmentsFailed,
  assignmentsHasMore,
  assignmentsLoading,
  completedAssignments,
  copy,
  openAssignments,
  overdueAssignments,
  practiceOpen,
  profile,
  sidebar,
  onOpenAssignment,
  onPageChange,
}: {
  announcement: StudentTeacherAnnouncement | undefined;
  assignmentsFailed: boolean;
  assignmentsHasMore: boolean;
  assignmentsLoading: boolean;
  completedAssignments: StudentDashboardAssignment[];
  copy: DashboardCopy;
  openAssignments: StudentDashboardAssignment[];
  overdueAssignments: StudentDashboardAssignment[];
  /** Signed-in students only: a guest has no "Tự ôn". */
  practiceOpen: boolean;
  profile: StudentDashboardProfile;
  sidebar: StudentSidebarData;
  onOpenAssignment: (assignmentId: string) => void;
  onPageChange: (page: StudentPageKey, assignmentFilter?: AssignmentFilter) => void;
}) {
  const now = useServerNow();
  const { focus, owed, rest } = overviewWork(openAssignments, now);
  const noelNow = useNoelPhase() !== null;
  const newYear = useNewYearPhase() !== null;
  const ready = !assignmentsLoading && !assignmentsFailed;
  const homework = seasonHomework({ assignmentsFailed, assignmentsHasMore, assignmentsLoading, completedAssignments, openAssignments, profile });

  return (
    <Stack spacing={2}>
      <Stack className="ny-onground" spacing={0.5}>
        {noelNow ? <NoelGreeting name={profile.name} /> : null}
        <Typography component="h1" variant="h1">Việc cần làm</Typography>
        <Typography color="textSecondary" variant="body2">{[profile.className, todoHeadline(owed, now)].filter(Boolean).join(" · ")}</Typography>
      </Stack>

      {noelNow ? <StudentNoelTrain {...homework} mobile /> : null}

      {newYear ? <StudentNewYearSlot {...homework} mobile /> : null}

      {/* As tall as the card and its first rows, so the page does not jump when they arrive. */}
      {assignmentsLoading ? <><Skeleton height={168} variant="rounded" /><Skeleton height={160} variant="rounded" /></> : null}
      {assignmentsFailed ? <PanelNote description="Tải lại trang sau ít phút. Nếu vẫn lỗi thì báo giáo viên." title="Chưa tải được bài tập" /> : null}
      {ready && focus ? <FocusCard a={focus} mobile now={now} onOpen={onOpenAssignment} /> : null}
      {ready && openAssignments.length === 0 ? (completedAssignments.length > 0
        ? <PanelNote description={copy.todayDoneDescription} title={copy.heroAllDone} />
        : <PanelNote description={copy.todayEmptyDescription} title={copy.heroEmpty} />) : null}

      {ready && (rest.length > 0 || overdueAssignments.length > 0) ? (
        <Box aria-labelledby="student-rest" component="section" sx={boardCardSx}>
          <Box sx={{ alignItems: "center", display: "flex", justifyContent: "space-between", pl: 2, pr: 1, py: 0.5 }}>
            <Typography component="h2" id="student-rest" variant="subtitle1">{rest.length > 0 ? `Bài còn lại (${rest.length})` : "Bài quá hạn"}</Typography>
            <Button onClick={() => onPageChange("assignments", "todo")} sx={{ minHeight: 44 }} variant="text">Xem tất cả</Button>
          </Box>
          {rest.length > 0 ? <Box sx={topLine}>{rest.slice(0, ROWS).map((a) => <TodoPhoneRow a={a} contained={false} key={a.id} now={now} onOpen={onOpenAssignment} showKind />)}</Box> : null}
          {overdueAssignments.length > 0 ? (
            <Box sx={{ ...topLine, alignItems: "center", display: "flex", justifyContent: "space-between", pl: 2, pr: 1, py: 0.5 }}>
              <Typography color="error" variant="body2">{`${overdueAssignments.length} bài đã quá hạn`}</Typography>
              <Button color="error" onClick={() => onPageChange("assignments", "overdue")} sx={{ minHeight: 44 }} variant="text">Xem</Button>
            </Box>
          ) : null}
        </Box>
      ) : null}

      <StudentProgressCards data={sidebar} onOpenRank={() => onPageChange("ranking")} />

      {practiceOpen ? <StudentPracticeCard onOpen={() => onPageChange("practice")} /> : null}

      <StudentNewYearGoalSlot accountId={profile.id} />

      {announcement ? (
        <Box component="section" aria-label={copy.announcementTitle} sx={{ ...boardCardSx, p: 2 }}>
          <Typography color="primary.main" variant="caption">{copy.announcementTitle}</Typography>
          <Typography variant="subtitle2" sx={{ mt: 0.5 }}>{announcement.title}</Typography>
          <Typography color="textSecondary" variant="body2" sx={{ ...clampSx, mt: 0.5 }}>{announcement.content}</Typography>
        </Box>
      ) : null}

      {/* The phone dock has no discussion tab: this is its entry point. */}
      <Button className="ny-onground" onClick={() => onPageChange("discussion")} size="small" sx={{ alignSelf: "flex-start", minHeight: 44 }} variant="text">Mở diễn đàn</Button>
    </Stack>
  );
}

function PanelNote({ description, title }: { description: string; title: string }) {
  return (
    <Box sx={{ ...boardCardSx, p: 2 }}>
      <Typography variant="subtitle2">{title}</Typography>
      <Typography color="textSecondary" variant="body2" sx={{ mt: 0.5 }}>{description}</Typography>
    </Box>
  );
}
