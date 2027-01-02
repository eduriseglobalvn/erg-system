import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";

import { ergChipTabsSx, ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import { ClassFullBoardPage } from "@/features/elearning/class-leaderboard/components/class-full-board-page";
import { RankingView } from "@/features/elearning/student-dashboard/components/student-dashboard-ranking-view";
import type { DashboardCopy } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import type { StudentDashboardAssignment, StudentDashboardProfile } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { FramePickerPage } from "@/features/elearning/student-tier/components/frame-picker-page";
import { MasterRankBoardPage } from "@/features/elearning/student-tier/components/master-rank-board-page";
import { GradeRankBoardPage } from "@/features/elearning/student-tier/components/grade-rank-board-page";
import { RankPage } from "@/features/elearning/student-tier/components/rank-page";

/**
 * null = "Rank của bạn"; "classRank" = LP board of the class; "grade" = the grade in the school; "system" = the grade in every school;
 * "master" = the same tab, its Cao thủ tier only; "class" = the class XP board (H08), "board" its whole list (H14); "frames" = H17.
 */
export type TierView = "classRank" | "grade" | "system" | "master" | "class" | "board" | "frames";

type Tabbed = "rank" | "classRank" | "grade" | "system" | "class";
const BOARDS = ["classRank", "grade", "system"] as const;

/** The "Rank" area: own rank, the grade rank board and, while the teacher keeps it on, the class XP board. */
export function StudentRankingSurface({ accountId, copy, leaderboardEnabled, name, openAssignments, profile, view, onDoAssignments, onView }: {
  accountId: string;
  copy: DashboardCopy;
  leaderboardEnabled: boolean;
  name: string;
  openAssignments: StudentDashboardAssignment[];
  profile: StudentDashboardProfile;
  view: TierView | null;
  onDoAssignments: () => void;
  onView: (view: TierView | null) => void;
}) {
  const gradeLabel = profile.gradeLabel || "khối";
  if (view === "frames") return <FramePickerPage accountId={accountId} className={profile.className} studentName={name} onBack={() => onView(null)} onDone={() => onView(null)} />;
  if (view === "board" && leaderboardEnabled) return <ClassFullBoardPage accountId={accountId} classId={profile.classId ?? ""} onBack={() => onView("class")} />;
  const tab: Tabbed = view === "master" ? "system" : BOARDS.find((board) => board === view) ?? (view === "class" && leaderboardEnabled ? "class" : "rank");
  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Tabs aria-label="Rank" value={tab} variant="scrollable" scrollButtons={false} onChange={(_, next: Tabbed) => onView(next === "rank" ? null : next)} sx={{ ...ergSegmentedTabsSx, justifySelf: { md: "start" }, maxWidth: "100%" }}>
        <Tab value="rank" label="Rank của bạn" />
        <Tab value="classRank" label="Rank lớp" />
        <Tab value="grade" label="Rank khối" />
        <Tab value="system" label="Toàn hệ thống" />
        {leaderboardEnabled ? <Tab value="class" label="Thi đua lớp" /> : null}
      </Tabs>
      {tab === "system" ? (
        <Tabs aria-label="Bậc hiện trên bảng" value={view} onChange={(_, next: TierView) => onView(next)} sx={ergChipTabsSx}>
          <Tab value="system" label="Mọi bậc" />
          <Tab value="master" label="Chỉ bậc Cao thủ" />
        </Tabs>
      ) : null}
      {view === "master" ? <MasterRankBoardPage accountId={accountId} gradeLabel={gradeLabel} /> : tab === "classRank" || tab === "grade" || tab === "system" ? (
        <GradeRankBoardPage key={tab} accountId={accountId} gradeLabel={gradeLabel} scope={tab === "classRank" ? "CLASS" : tab === "system" ? "SYSTEM" : "SCHOOL"} />
      ) : tab === "class" ? (
        <RankingView
          accountId={accountId} classId={profile.classId ?? ""} copy={copy} gradeLabel={profile.gradeLabel || undefined}
          onOpenFullBoard={() => onView("board")}
          openAssignments={openAssignments.filter((a) => a.status === "not_started" || a.status === "in_progress")} onDoAssignments={onDoAssignments}
        />
      ) : (
        <RankPage accountId={accountId} classId={leaderboardEnabled ? profile.classId ?? "" : ""} className={profile.className} gradeLabel={gradeLabel} studentName={name} onOpenView={onView} onDoAssignments={onDoAssignments} onOpenFrames={() => onView("frames")} />
      )}
    </Box>
  );
}
