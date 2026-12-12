import { useState } from "react";
import AssignmentRoundedIcon from "@mui/icons-material/AssignmentRounded";
import LeaderboardRoundedIcon from "@mui/icons-material/LeaderboardRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";

import { ErgEmptyState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import { classLeaderboardKeys, loadClassLeaderboard } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { ClassLeaderboardTable } from "@/features/elearning/class-leaderboard/components/class-leaderboard-table";
import { ClassRankSummary } from "@/features/elearning/class-leaderboard/components/class-rank-summary";
import { leaderboardSeasonLabel } from "@/features/elearning/class-leaderboard/leaderboard-period";
import { PodiumArena } from "@/features/elearning/class-leaderboard/components/podium-arena";
import { previewSubmissionHref } from "@/features/elearning/student-dashboard/utils/student-preview-class";
import { lmsAssignmentReadQueryKeys } from "@/features/lms/api/lms-assignment-command-query";
import { loadLmsTeacherHomeworkWorkspace, mapAssignmentsToRuns } from "@/features/lms/api/lms-teacher-homework-api";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

type PreviewClass = { id: string; name?: string | null };

const cardSx = { bgcolor: "background.paper", border: 1, borderColor: t.color.border, borderRadius: `${t.radius.card}px`, p: 2 } as const;

const PREVIEW_PAGES = ["overview", "assignments", "ranking"] as const;

/** Tabs that show the previewed class's data; the others keep their normal (teacher-account) content. */
export function isStudentPreviewPage(page: string): page is (typeof PREVIEW_PAGES)[number] {
  return (PREVIEW_PAGES as readonly string[]).includes(page);
}

/** Teacher preview: the class's data through teacher queries instead of the teacher's own (empty) student data. */
export function StudentPreviewClassPage({ page, previewClass }: { page: (typeof PREVIEW_PAGES)[number]; previewClass: PreviewClass | null }) {
  if (!previewClass) return <PreviewPickClass />;
  return page === "ranking" ? <PreviewClassRanking previewClass={previewClass} /> : <PreviewClassAssignments previewClass={previewClass} />;
}

/** Teacher preview without a class: student-only data would be the teacher's own (empty), so ask for a class instead. */
function PreviewPickClass() {
  return <ErgEmptyState icon={<SchoolRoundedIcon />} title="Chọn lớp để xem như học sinh" description="Chọn lớp ở dải thông báo phía trên để xem xếp hạng và bài tập của lớp đó." />;
}

/** Ranking tab in teacher preview: the class LP ranks and XP board through the teacher (manager) queries. */
function PreviewClassRanking({ previewClass }: { previewClass: PreviewClass }) {
  const [tab, setTab] = useState<"rank" | "xp">("rank");
  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Tabs aria-label="Rank" value={tab} onChange={(_, next: "rank" | "xp") => setTab(next)} sx={{ ...ergSegmentedTabsSx, justifySelf: { md: "start" } }}>
        <Tab value="rank" label="Rank lớp" />
        <Tab value="xp" label="Thi đua lớp" />
      </Tabs>
      {tab === "rank" ? <ClassRankSummary portal="lms" classId={previewClass.id} schoolId="" /> : <PreviewClassBoard previewClass={previewClass} />}
    </Box>
  );
}

function PreviewClassBoard({ previewClass }: { previewClass: PreviewClass }) {
  const board = useQuery({
    queryKey: classLeaderboardKeys.board("lms", previewClass.id, "COURSE"),
    queryFn: ({ signal }) => loadClassLeaderboard("lms", previewClass.id, "COURSE", signal),
  });
  if (board.isPending) return <ErgSkeleton height={240} />;
  const entries = board.data?.entries ?? [];
  if (!entries.length) return <ErgEmptyState icon={<LeaderboardRoundedIcon />} title="Lớp chưa có học sinh" description="Khi lớp có học sinh, bảng xếp hạng sẽ hiện ở đây." />;
  const hasPodium = entries.some((entry) => entry.rank != null && entry.rank <= 3);
  return (
    <Stack spacing={2}>
      {hasPodium ? <PodiumArena entries={entries} subtitle={`XP cả ${leaderboardSeasonLabel().toLowerCase()}`} title={`Top 3 lớp ${previewClass.name || ""}`.trim()} /> : null}
      <ClassLeaderboardTable all entries={entries} skipPodium={hasPodium} total={entries.length} />
    </Stack>
  );
}

/** Assignments (and overview) in teacher preview: the class's active assignments, read-only, each opening the submission review. */
function PreviewClassAssignments({ previewClass }: { previewClass: PreviewClass }) {
  const workspace = useQuery({
    queryKey: lmsAssignmentReadQueryKeys.homeworkWorkspace(undefined, undefined, previewClass.id),
    queryFn: ({ signal }) => loadLmsTeacherHomeworkWorkspace({ academicClassId: previewClass.id, page: 0, size: 50, status: "active" }, signal),
  });
  if (workspace.isPending) return <ErgSkeleton height={240} />;
  const runs = workspace.data ? mapAssignmentsToRuns(workspace.data.assignments.items, workspace.data.classOptions) : [];
  if (!runs.length) return <ErgEmptyState icon={<AssignmentRoundedIcon />} title="Lớp chưa có bài tập" description={workspace.isError ? "Không tải được bài tập của lớp." : "Bài tập giao cho lớp sẽ hiện ở đây."} />;
  return (
    <Stack spacing={1.5}>
      <Typography variant="h6">{`Bài tập của lớp ${previewClass.name || ""}`.trim()}</Typography>
      {runs.map((run) => (
        <Stack key={run.id} direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ ...cardSx, alignItems: { sm: "center" } }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle2">{run.title}</Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              {[run.subjectLabel, run.dueLabel, `${run.submittedCount ?? 0}${run.recipientCount ? `/${run.recipientCount}` : ""} đã nộp`].filter(Boolean).join(" · ")}
            </Typography>
          </Box>
          <Button variant="outlined" href={previewSubmissionHref(previewClass.id, run.id)}>Xem bài làm</Button>
        </Stack>
      ))}
    </Stack>
  );
}
