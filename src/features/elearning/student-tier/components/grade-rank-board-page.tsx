import Box from "@mui/material/Box";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";

import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { RankBoard } from "@/features/elearning/student-tier/components/rank-board";
import { TierError, TierHeader, TierLoading } from "@/features/elearning/student-tier/components/tier-parts";
import { useGradeRankBoard } from "@/features/elearning/student-tier/components/use-student-tier";

/** "Bảng rank khối": the school + grade ordered by tier, division and XP (server order). */
export function GradeRankBoardPage({ accountId, gradeLabel = "khối", onBack }: { accountId: string; gradeLabel?: string; onBack?: () => void }) {
  const phone = useMediaQuery(useTheme().breakpoints.down("sm"));
  const board = useGradeRankBoard(accountId);
  const rows = board.data ?? [];
  return (
    <Box sx={{ display: "grid", gap: 2.5 }}>
      <TierHeader title="Bảng rank khối" subtitle={`Các bạn ${gradeLabel} cùng trường, xếp theo bậc, cấp rồi XP · Thách đấu là Cao thủ trong top 10 XP`} onBack={onBack} />
      {board.isPending ? <TierLoading /> : board.isError ? <TierError onRetry={() => void board.refetch()} /> : rows.length === 0 ? (
        <ErgEmptyState title="Chưa có ai được xếp hạng" description="Bảng hiện các bạn cùng khối khi có người nộp bài trong mùa này." />
      ) : <RankBoard entries={rows} label="Bảng rank khối" phone={phone} place="class" />}
    </Box>
  );
}
