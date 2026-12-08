import Box from "@mui/material/Box";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";

import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import type { RankBoardScope } from "@/features/elearning/student-tier/api/student-tier-api";
import { RankBoard } from "@/features/elearning/student-tier/components/rank-board";
import { TierError, TierHeader, TierLoading } from "@/features/elearning/student-tier/components/tier-parts";
import { useGradeRankBoard } from "@/features/elearning/student-tier/components/use-student-tier";

const ORDER = "xếp theo bậc, cấp rồi XP";

function copyOf(scope: RankBoardScope, gradeLabel: string) {
  if (scope === "CLASS") return { title: "Rank lớp", subtitle: `Các bạn cùng lớp, ${ORDER}`, empty: "Bảng hiện các bạn cùng lớp khi có người nộp bài trong mùa này.", place: undefined };
  if (scope === "SYSTEM") return { title: `Xếp hạng hệ thống ${gradeLabel}`, subtitle: `Các bạn ${gradeLabel} ở mọi trường trong hệ thống, ${ORDER}`, empty: `Bảng hiện các bạn ${gradeLabel} khắp hệ thống khi có người nộp bài trong mùa này.`, place: "school" as const };
  return { title: `Rank ${gradeLabel}`, subtitle: `Các bạn ${gradeLabel} cùng trường, ${ORDER} · Thách đấu là Cao thủ trong top 10 XP`, empty: "Bảng hiện các bạn cùng khối khi có người nộp bài trong mùa này.", place: "class" as const };
}

/** One LP board (server order): the student's class, their grade in the school, or their grade in every school. */
export function GradeRankBoardPage({ accountId, gradeLabel = "khối", scope = "SCHOOL", onBack }: { accountId: string; gradeLabel?: string; scope?: RankBoardScope; onBack?: () => void }) {
  const phone = useMediaQuery(useTheme().breakpoints.down("sm"));
  const board = useGradeRankBoard(accountId, scope);
  const rows = board.data ?? [];
  const copy = copyOf(scope, gradeLabel);
  return (
    <Box sx={{ display: "grid", gap: 2.5 }}>
      <TierHeader title={copy.title} subtitle={copy.subtitle} onBack={onBack} />
      {board.isPending ? <TierLoading /> : board.isError ? <TierError onRetry={() => void board.refetch()} /> : rows.length === 0 ? (
        <ErgEmptyState title="Chưa có ai được xếp hạng" description={copy.empty} />
      ) : <RankBoard entries={rows} label={copy.title} phone={phone} place={copy.place} />}
    </Box>
  );
}
