import type { ReactNode } from "react";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import ShieldRoundedIcon from "@mui/icons-material/ShieldRounded";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTierEmblem } from "@/components/erg-mui/erg-tier";
import { formatDateVi } from "@/domain/formatters/format-date";
import { tierLabel, type TierKey } from "@/domain/student-tier/tiers";
import type { MyRank } from "@/features/elearning/student-tier/api/student-tier-api";
import { RankHistoryCard, RankRulesCard } from "@/features/elearning/student-tier/components/rank-history";
import { FramesCard, RankLadder } from "@/features/elearning/student-tier/components/rank-ladder";
import { TierError, TierHeader, TierLoading, TierProgress, cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { useMyRank } from "@/features/elearning/student-tier/components/use-student-tier";
import { PLACEMENT_GAMES, asTier, lpProgress, nextRankStep, rankLpLabel } from "@/features/elearning/student-tier/tier-format";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type RankPageProps = {
  accountId: string;
  studentName: string;
  /** "khối 7" */
  gradeLabel?: string;
  onBack?: () => void;
  onOpenFrames?: () => void;
  onDoAssignments?: () => void;
};

function Cta({ onDoAssignments }: { onDoAssignments?: () => void }) {
  return <ErgButton data-design="H15.cta" variant="contained" trailingIcon={<ArrowForwardRoundedIcon />} onClick={onDoAssignments} sx={{ justifySelf: { xs: "stretch", md: "start" } }}>Làm bài lấy LP</ErgButton>;
}

function Badge({ icon, children, color, bg }: { icon: ReactNode; children: string; color: string; bg: string }) {
  return <Box component="span" sx={{ alignItems: "center", bgcolor: bg, borderRadius: `${t.radius.chip}px`, color, display: "inline-flex", gap: 0.5, px: 1, py: 0.25, typography: "caption", fontWeight: "fontWeightBold" }}>{icon}{children}</Box>;
}

function RankedHero({ me, tier, gradeLabel, phone, onDoAssignments }: { me: MyRank; tier: TierKey; gradeLabel: string; phone: boolean; onDoAssignments?: () => void }) {
  const tint = t.tierTint[tier];
  const next = nextRankStep(tier, me.division);
  // The backend keeps Gỗ 4 at 0 LP, and an active shield keeps division 4 from dropping a tier.
  const floor = tier === "go" && me.division === 4;
  const shielded = me.shieldRemaining > 0 && me.division === 4;
  const below = floor ? "" : shielded ? " · có khiên nên không rớt bậc" : " · dưới 0 LP thì xuống cấp";
  return (
    <Box data-design="H15.hero" sx={{ ...cardSx, background: `linear-gradient(120deg, ${tint.from} 0, ${t.color.surface} 55%)`, display: "grid", gap: { xs: 2, md: 3 }, gridTemplateColumns: { xs: "1fr", md: "auto minmax(0,460px)" }, justifyContent: "space-between", overflow: "hidden", position: "relative" }}>
      <Box sx={{ alignItems: "center", display: "flex", flexDirection: { xs: "column", md: "row" }, gap: phone ? 1 : 2.5, textAlign: { xs: "center", md: "left" } }}>
        <ErgTierEmblem tier={tier} size={phone ? 86 : 110} />
        <Box sx={{ display: "grid", gap: { xs: 0.5, md: 1 }, justifyItems: { xs: "center", md: "start" } }}>
          <Typography component="p" data-design="H15.tierName" sx={{ ...t.type.display, color: t.tierTitle[tier], lineHeight: 1.1 }}>{rankLpLabel(tier, me.division, me.lp)}</Typography>
          {me.gradeRank ? <Typography sx={{ ...t.type.small, color: "text.secondary" }}>{`#${me.gradeRank} / ${me.gradeSize} ${gradeLabel}`}</Typography> : null}
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, justifyContent: { xs: "center", md: "flex-start" } }}>
            {me.challenger ? <Badge icon={<EmojiEventsRoundedIcon sx={{ fontSize: t.size.iconSm }} />} color={t.color.surface} bg={t.medal.gold}>{me.gradeRank ? `Thách đấu #${me.gradeRank}` : "Thách đấu"}</Badge> : null}
            {me.shieldRemaining > 0 ? <Badge icon={<ShieldRoundedIcon sx={{ fontSize: t.size.iconSm }} />} color={t.statusTint.info.color} bg={t.statusTint.info.bg}>{`Khiên: còn ${me.shieldRemaining} bài không rớt bậc`}</Badge> : null}
          </Box>
        </Box>
      </Box>
      <Box sx={{ alignContent: "center", display: "grid", gap: 2 }}>
        {next ? (
          <Box data-design="H15.segments">
            <Box sx={{ alignItems: "baseline", display: "flex", gap: 1, justifyContent: "space-between", mb: 1 }}>
              <Typography variant="subtitle2">{`Lên ${tierLabel(next.tier, next.division)}`}</Typography>
              <Typography variant="caption" sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>{`${me.lp} / 100 LP`}</Typography>
            </Box>
            <TierProgress tier={tier} value={lpProgress(me.lp)} height={12} />
            <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mt: 0.75 }}>{`Còn ${Math.max(0, 100 - me.lp)} LP${below}`}</Typography>
          </Box>
        ) : (
          <Typography sx={{ ...t.type.small, color: "text.secondary" }}>Cao thủ không còn cấp: LP cộng dồn. Top 10 LP của khối được danh hiệu Thách đấu.</Typography>
        )}
        <Cta onDoAssignments={onDoAssignments} />
      </Box>
    </Box>
  );
}

function PlacementHero({ remaining, onDoAssignments }: { remaining: number; onDoAssignments?: () => void }) {
  const played = PLACEMENT_GAMES - remaining;
  return (
    <Box data-design="H15.hero" sx={{ ...cardSx, display: "grid", gap: 2, justifyItems: { xs: "center", md: "start" }, textAlign: { xs: "center", md: "left" } }}>
      <Typography component="p" sx={{ ...t.type.display, lineHeight: 1.1 }}>Đang định vị</Typography>
      <Box aria-label={`Đã làm ${played} trên ${PLACEMENT_GAMES} bài định vị`} role="img" sx={{ display: "flex", gap: 1 }}>
        {Array.from({ length: PLACEMENT_GAMES }, (_, i) => (
          <Box key={i} sx={{ bgcolor: i < played ? "primary.main" : "transparent", border: 2, borderColor: i < played ? "primary.main" : t.color.borderStrong, borderRadius: "50%", height: 16, width: 16 }} />
        ))}
      </Box>
      <Typography variant="subtitle1">{`Còn ${remaining} bài định vị`}</Typography>
      <Typography sx={{ ...t.type.small, color: "text.secondary", maxWidth: 520 }}>Làm 3 bài đầu tiên để được xếp hạng. Chỉ định vị một lần: sang mùa mới bạn tụt 1 bậc, không định vị lại. Điểm trung bình dưới 5 vào Gỗ 4, từ 5 vào Sắt 4, từ 6,5 vào Đồng 4, từ 8 vào Bạc 4, từ 9,5 vào Vàng 4. Bỏ bài tính 0 điểm.</Typography>
      <Cta onDoAssignments={onDoAssignments} />
    </Box>
  );
}

/** "Rank của bạn" (design H15 web, H15m phone): rank and LP, the 8×4 ladder, the LP rules, the LP history and the frames. */
export function RankPage({ accountId, studentName, gradeLabel = "khối", onBack, onOpenFrames, onDoAssignments }: RankPageProps) {
  const phone = useMediaQuery(useTheme().breakpoints.down("md"));
  const mine = useMyRank(accountId);
  const me = mine.data;
  const tier = me && me.placementRemaining === 0 ? asTier(me.tierKey) : null;
  // Placed but with a tier this build does not know: show the error, not "Còn 0 bài định vị".
  const unknownTier = Boolean(me && me.placementRemaining === 0 && !tier);
  return (
    <Box sx={{ display: "grid", gap: 2.5 }}>
      <TierHeader title="Rank của bạn" subtitle={me ? `${me.season.label} · kết thúc ${formatDateVi(me.season.endsOn)}` : undefined} onBack={onBack} />
      {mine.isPending ? <TierLoading /> : mine.isError || !me || unknownTier ? <TierError onRetry={() => void mine.refetch()} /> : (
        <>
          {tier ? <RankedHero me={me} tier={tier} gradeLabel={gradeLabel} phone={phone} onDoAssignments={onDoAssignments} /> : <PlacementHero remaining={me.placementRemaining} onDoAssignments={onDoAssignments} />}
          <RankLadder current={tier} division={me.division ?? null} studentName={studentName} wide={!phone} />
          <Box sx={{ alignItems: "start", display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" } }}>
            <RankHistoryCard changes={me.recentChanges} />
            <Box sx={{ display: "grid", gap: 2.5 }}>
              <RankRulesCard />
              <FramesCard accountId={accountId} studentName={studentName} tier={tier} onOpenFrames={onOpenFrames} />
            </Box>
          </Box>
        </>
      )}
    </Box>
  );
}
