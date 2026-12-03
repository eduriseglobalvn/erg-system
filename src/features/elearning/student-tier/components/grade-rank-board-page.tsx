import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ErgTierChip } from "@/components/erg-mui/erg-tier";
import { tierLabel } from "@/domain/student-tier/tiers";
import type { RankBoardEntry } from "@/features/elearning/student-tier/api/student-tier-api";
import { TierAvatar, TierError, TierHeader, TierLoading, cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { useGradeRankBoard } from "@/features/elearning/student-tier/components/use-student-tier";
import { asTier } from "@/features/elearning/student-tier/tier-format";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

function BoardRow({ entry }: { entry: RankBoardEntry }) {
  const tier = asTier(entry.tierKey);
  return (
    <Box component="li" aria-current={entry.isViewer ? "true" : undefined} data-viewer={entry.isViewer || undefined} sx={{ alignItems: "center", bgcolor: entry.isViewer ? t.statusTint.info.bg : "transparent", borderTop: 1, borderColor: t.color.divider, display: "flex", gap: 1.5, px: { xs: 1.5, md: 2 }, py: 1.25 }}>
      <Typography variant="subtitle2" sx={{ color: "text.secondary", flexShrink: 0, textAlign: "right", width: 28 }}>{entry.rank}</Typography>
      <TierAvatar name={entry.name} tier={asTier(entry.frameKey)} size={36} />
      <Box sx={{ display: "grid", flex: 1, gap: 0.25, minWidth: 0 }}>
        <Typography noWrap variant="subtitle2">{entry.isViewer ? `${entry.name} (bạn)` : entry.name}</Typography>
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 0.5 }}>
          {tier ? <ErgTierChip tier={tier}>{tierLabel(tier, entry.division)}</ErgTierChip> : null}
          {entry.challenger ? (
            <Box component="span" sx={{ alignItems: "center", bgcolor: t.medal.gold, borderRadius: `${t.radius.chip}px`, color: t.color.surface, display: "inline-flex", gap: 0.25, px: 0.75, typography: "caption", fontWeight: "fontWeightBold" }}>
              <EmojiEventsRoundedIcon sx={{ fontSize: t.size.iconSm }} />Thách đấu
            </Box>
          ) : null}
        </Box>
      </Box>
      <Typography variant="subtitle2" sx={{ flexShrink: 0, fontWeight: "fontWeightBold", whiteSpace: "nowrap" }}>{`${entry.lp} LP`}</Typography>
    </Box>
  );
}

/** "Bảng rank khối": the school + grade ordered by tier, division and LP (server order). */
export function GradeRankBoardPage({ accountId, gradeLabel = "khối", onBack }: { accountId: string; gradeLabel?: string; onBack?: () => void }) {
  const board = useGradeRankBoard(accountId);
  const rows = board.data ?? [];
  return (
    <Box sx={{ display: "grid", gap: 2.5 }}>
      <TierHeader title="Bảng rank khối" subtitle={`Các bạn ${gradeLabel} cùng trường, xếp theo bậc, cấp rồi LP · Thách đấu là Cao thủ trong top 10 LP`} onBack={onBack} />
      {board.isPending ? <TierLoading /> : board.isError ? <TierError onRetry={() => void board.refetch()} /> : rows.length === 0 ? (
        <ErgEmptyState title="Chưa có ai được xếp hạng" description="Bảng hiện các bạn đã xong 3 bài định vị trong mùa này." />
      ) : (
        <Box component="ol" aria-label="Bảng rank khối" sx={{ ...cardSx, listStyle: "none", m: 0, overflow: "hidden", p: 0, "& > li:first-of-type": { borderTop: 0 } }}>
          {rows.map((entry) => <BoardRow key={entry.studentId} entry={entry} />)}
        </Box>
      )}
    </Box>
  );
}
