import Bell from "@mui/icons-material/NotificationsNoneRounded";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import { useNoelPhase } from "@/themes/use-noel-phase";
import { useNewYearPhase } from "@/themes/use-new-year-phase";
import { StudentNewYearGoalSlot, StudentNewYearSlot } from "@/features/elearning/student-dashboard/components/student-new-year-slot";
import { StudentNoelTrain } from "@/features/elearning/student-dashboard/components/student-noel-train";
import { nameInitials } from "@/domain/formatters/format-initials";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { StudentProgressCards } from "@/features/elearning/student-dashboard/components/student-progress-cards";
import type { StudentSidebarData } from "@/features/elearning/student-dashboard/hooks/use-student-sidebar-data";
import type { DashboardCopy, StudentPageKey } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import type { StudentDashboardAssignment, StudentDashboardProfile, StudentTeacherAnnouncement } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { getDiscussionOverviewPreview } from "@/features/elearning/student-dashboard/utils/discussion-overview";
import { countedScore10, countedTen, overviewWork, scoreBand, shortDateTime, submittedStats, todoHeadline, seasonHomework } from "@/features/elearning/student-dashboard/utils/assignment-board";
import { serverAverageTen } from "@/features/elearning/student-dashboard/utils/student-overview-hero";
import { elevatedCardSx, Stack } from "@/features/elearning/student-dashboard/components/student-dashboard-workspace-styles";
import type { AssignmentFilter } from "@/features/elearning/student-dashboard/components/student-dashboard-assignments-view";
import { boardCardSx } from "@/features/elearning/student-dashboard/components/student-assignment-parts";
import { FocusCard, TodoRow } from "@/features/elearning/student-dashboard/components/student-assignment-todo";
import { PageHeader, SectionCard, AnnouncementCard, EmptyPanel, SkeletonRow } from "@/features/elearning/student-dashboard/components/student-dashboard-view-primitives";
import { useServerNow } from "@/lib/server-clock";

const BAND_COLOR = { error: "error.main", ok: "success.main", primary: "primary.main" } as const;
const clamp2Sx = { display: "-webkit-box", overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: 2 } as const;

/** Three figures in one card; each opens the page that explains it. */
function OverviewStats({ items }: { items: { label: string; value: string | number; onClick: () => void }[] }) {
  return (
    <Box sx={{ ...boardCardSx, display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
      {items.map((item) => (
        <ButtonBase key={item.label} onClick={item.onClick} sx={{ display: "block", px: 2, py: 1.75, textAlign: "left", "& + &": { borderLeft: 1, borderColor: "divider" }, "&:hover, &.Mui-focusVisible": { bgcolor: t.color.surfaceMuted } }}>
          <Typography component="span" sx={{ display: "block", fontVariantNumeric: "tabular-nums" }} variant="h3">{item.value}</Typography>
          <Typography color="textSecondary" component="span" variant="caption">{item.label}</Typography>
        </ButtonBase>
      ))}
    </Box>
  );
}

/**
 * Desktop overview: the one thing to do next as a card with the page's only contained button,
 * then the rest of the work in the same rows as Bài tập; figures, new scores and class news on the side.
 */
export function OverviewView({ announcement, assignmentsFailed, assignmentsHasMore, assignmentsLoading, completedAssignments, copy, discussionPreview, openAssignments, overdueAssignments, profile, sidebar, onOpenAssignment, onPageChange }: { announcement: StudentTeacherAnnouncement | undefined; assignmentsFailed: boolean; assignmentsHasMore: boolean; assignmentsLoading: boolean; completedAssignments: StudentDashboardAssignment[]; copy: DashboardCopy; discussionPreview: ReturnType<typeof getDiscussionOverviewPreview>; openAssignments: StudentDashboardAssignment[]; overdueAssignments: StudentDashboardAssignment[]; profile: StudentDashboardProfile; sidebar: StudentSidebarData; onOpenAssignment: (assignmentId: string) => void; onPageChange: (page: StudentPageKey, assignmentFilter?: AssignmentFilter) => void; }) {
  const now = useServerNow();
  // Overdue work has its own tab and its own actions (nộp muộn / hỏi thầy cô); here it is one line.
  const { focus, owed, rest } = overviewWork(openAssignments, now);
  // The server's average covers every assignment; the loaded page is only the fallback.
  const loadedStats = submittedStats(completedAssignments);
  const average = (loadedStats.count > 0 ? serverAverageTen(profile)?.averageTen : undefined) ?? loadedStats.averageTen;
  const recentScores = completedAssignments.filter((a) => countedTen(a) !== null).sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? "")).slice(0, 4);
  const subtitle = [profile.className, todoHeadline(owed, now)].filter(Boolean).join(" · ");
  const noelNow = useNoelPhase() !== null;
  const newYear = useNewYearPhase() !== null;
  const show = (value: string | number) => (assignmentsFailed ? "—" : value);
  const homework = seasonHomework({ assignmentsFailed, assignmentsHasMore, assignmentsLoading, completedAssignments, openAssignments, profile });
  const ready = !assignmentsLoading && !assignmentsFailed;
  return (
    <Stack spacing={2.5}>
      <Box className="ny-onground">
        <Typography component="h1" variant="h1" sx={t.type.pageTitle}>Việc cần làm hôm nay</Typography>
        <Typography color="text.secondary" sx={{ ...t.type.pageLead, mt: 0.5 }}>{subtitle}</Typography>
      </Box>
      {newYear ? <StudentNewYearSlot {...homework} /> : null}
      {noelNow ? <StudentNoelTrain {...homework} /> : null}
      <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", lg: "1.7fr 1fr" }, alignItems: "start" }}>
        <Stack spacing={2}>
          {assignmentsLoading ? Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} />) : null}
          {assignmentsFailed ? <EmptyPanel description="Tải lại trang sau ít phút. Nếu vẫn lỗi thì báo giáo viên." title="Chưa tải được bài tập" /> : null}
          {ready && focus ? <FocusCard a={focus} mobile={false} now={now} onOpen={onOpenAssignment} /> : null}
          {ready && (rest.length > 0 || overdueAssignments.length > 0) ? (
            <Box sx={boardCardSx}>
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ pl: 2.5, pr: 1.5, py: 1 }}>
                <Typography component="h2" variant="subtitle1">{rest.length > 0 ? `Bài còn lại (${rest.length})` : "Bài quá hạn"}</Typography>
                <Button variant="text" onClick={() => onPageChange("assignments", "todo")} size="small">Tất cả bài tập</Button>
              </Stack>
              <Box sx={{ borderTop: 1, borderColor: "divider" }}>
                {rest.slice(0, 4).map((a) => <TodoRow key={a.id} a={a} compact contained={false} now={now} onOpen={onOpenAssignment} />)}
              </Box>
              {overdueAssignments.length > 0 ? (
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ borderTop: rest.length > 0 ? 1 : 0, borderColor: "divider", pl: 2.5, pr: 1.5, py: 1 }}>
                  <Typography color="error" variant="body2">{`${overdueAssignments.length} bài đã quá hạn`}</Typography>
                  <Button color="error" variant="text" onClick={() => onPageChange("assignments", "overdue")} size="small">Xem bài quá hạn</Button>
                </Stack>
              ) : null}
            </Box>
          ) : null}
          {ready && openAssignments.length === 0 ? (completedAssignments.length > 0
            ? <EmptyPanel description={copy.todayDoneDescription} title={copy.heroAllDone} />
            : <EmptyPanel description={copy.todayEmptyDescription} title={copy.heroEmpty} />) : null}
        </Stack>
        <Stack spacing={2.5}>
          <OverviewStats items={[
            { label: "Cần làm", onClick: () => onPageChange("assignments", "todo"), value: show(owed.length) },
            { label: "Đã nộp", onClick: () => onPageChange("assignments", "submitted"), value: show(completedAssignments.length) },
            { label: "Điểm trung bình", onClick: () => onPageChange("scores"), value: show(average || "—") },
          ]} />
          <StudentProgressCards data={sidebar} onOpenRank={() => onPageChange("ranking")} />
          <SectionCard action={<Button variant="text" onClick={() => onPageChange("scores")} size="small">Xem điểm số</Button>} title="Điểm mới">
            <Stack spacing={1.25}>
              {recentScores.length === 0 ? <EmptyPanel description="Nộp bài xong, điểm sẽ hiện ở đây." title="Chưa có điểm" /> : null}
              {recentScores.map((a) => (
                <Stack key={a.id} direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" noWrap>{a.title}</Typography>
                    <Typography color="text.secondary" variant="caption">{shortDateTime(a.submittedAt)}</Typography>
                  </Box>
                  <Typography sx={{ color: BAND_COLOR[scoreBand(countedTen(a) ?? 0, 10)], flexShrink: 0, fontVariantNumeric: "tabular-nums" }} variant="subtitle1">
                    {countedScore10(a)}<Typography color="text.secondary" component="span" variant="caption">/10</Typography>
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </SectionCard>
          <StudentNewYearGoalSlot accountId={profile.id} />
          {announcement ? (
            <SectionCard action={<Button variant="text" onClick={() => onPageChange("announcements")} size="small">Xem thêm</Button>} title={copy.announcementTitle}>
              <AnnouncementCard announcement={announcement} selected={false} />
            </SectionCard>
          ) : null}
          <SectionCard action={<Button variant="text" onClick={() => onPageChange("discussion")} size="small">Mở diễn đàn</Button>} title={copy.discussionTitle}>
            <Stack spacing={1.5}>
              {discussionPreview.length === 0 ? <EmptyPanel description={copy.discussionEmptyDescription} title={copy.discussionEmptyTitle} /> : null}
              {discussionPreview.map((post) => (
                <Stack key={post.id} direction="row" spacing={1.25} alignItems="flex-start">
                  <Avatar sx={{ bgcolor: "primary.main", height: 28, width: 28, typography: "caption" }}>{nameInitials(post.authorName)}</Avatar>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography noWrap variant="subtitle2">
                      {post.authorName}
                      <Typography color="text.secondary" component="span" variant="caption">{` · ${copy.discussionRepliesLabel(post.commentCount)}`}</Typography>
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={clamp2Sx}>{post.content}</Typography>
                  </Box>
                </Stack>
              ))}
            </Stack>
          </SectionCard>
        </Stack>
      </Box>
    </Stack>
  );
}

export function AnnouncementsView({ announcements, copy, selectedAnnouncementId }: { announcements: StudentTeacherAnnouncement[]; copy: DashboardCopy; selectedAnnouncementId: string | null; }) {
  return (
    <Stack spacing={2}>
      <PageHeader description={copy.announcementDescription} icon={<Bell sx={{ fontSize: 20 }} />} title={copy.announcementTitle} />
      <Card sx={elevatedCardSx}>
        <CardContent sx={{ p: { xs: 1.5, md: 2 } }}>
          <Stack spacing={1}>
            {announcements.map((announcement) => (
              <AnnouncementCard key={announcement.id} announcement={announcement} selected={selectedAnnouncementId === announcement.id} />
            ))}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
