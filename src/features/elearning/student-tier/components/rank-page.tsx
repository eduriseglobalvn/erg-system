import { useState, type ReactNode } from "react";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import ShieldRoundedIcon from "@mui/icons-material/ShieldRounded";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ergChipTabsSx } from "@/components/erg-mui/erg-tabs";
import { ErgTierCrest } from "@/components/erg-mui/erg-tier-crest";
import { formatDateTimeVi, formatDateVi } from "@/domain/formatters/format-date";
import { RANK_NAMES, divisionXp, tierLabel, type TierKey } from "@/domain/student-tier/tiers";
import type { MyRank } from "@/features/elearning/student-tier/api/student-tier-api";
import { RankCompare, type RankBoardView } from "@/features/elearning/student-tier/components/rank-compare";
import { RankHistoryCard, RankRulesCard } from "@/features/elearning/student-tier/components/rank-history";
import { FramesCard, RankLadder } from "@/features/elearning/student-tier/components/rank-ladder";
import { getInitials } from "@/features/elearning/student-dashboard/utils/student-dashboard-workspace-utils";
import { TierError, TierHeader, TierLoading, TierProgress, cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { useMyRank, useMyRankHistory } from "@/features/elearning/student-tier/components/use-student-tier";
import { asTier, emblemOf, lpProgress, nextRankStep, rankLpLabel, seriesNeedText } from "@/features/elearning/student-tier/tier-format";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type RankPageProps = {
  accountId: string;
  studentName: string;
  /** "khối 7" */
  gradeLabel?: string;
  /** The class for the "Trong lớp" card; empty when the class board is off. */
  classId?: string;
  className?: string;
  onBack?: () => void;
  onOpenView?: (view: RankBoardView) => void;
  onOpenFrames?: () => void;
  onDoAssignments?: () => void;
};

function Cta({ onDoAssignments }: { onDoAssignments?: () => void }) {
  return <ErgButton data-design="H15.cta" variant="contained" trailingIcon={<ArrowForwardRoundedIcon />} onClick={onDoAssignments} sx={{ justifySelf: { xs: "stretch", md: "start" } }}>Làm bài lấy XP</ErgButton>;
}

function Badge({ icon, children, color, bg }: { icon: ReactNode; children: string; color: string; bg: string }) {
  return <Box component="span" sx={{ alignItems: "center", bgcolor: bg, borderRadius: `${t.radius.chip}px`, color, display: "inline-flex", gap: 0.5, px: 1, py: 0.25, typography: "caption", fontWeight: "fontWeightBold" }}>{icon}{children}</Box>;
}

function RankedHero({ me, tier, gradeLabel, phone, studentName, onDoAssignments }: { me: MyRank; tier: TierKey; gradeLabel: string; phone: boolean; studentName: string; onDoAssignments?: () => void }) {
  const tint = t.tierTint[tier];
  const next = nextRankStep(tier, me.division);
  // The backend keeps Gỗ 4 at 0 XP, and an active shield keeps division 4 from dropping a tier.
  // A student with no hand-ins has no division yet and stands on the floor, Gỗ 4.
  const cap = divisionXp(tier) ?? 0;
  const floor = tier === "go" && (me.division ?? 4) === 4;
  const shielded = me.shieldRemaining > 0 && me.division === 4;
  const below = floor ? "" : shielded ? " · có khiên nên không rớt bậc" : " · dưới 0 XP thì xuống cấp";
  const caption = me.inSeries ? `Chuỗi thăng hạng ${me.seriesGames} bài, mỗi bài từ 8 điểm là thắng. ${seriesNeedText(me)}` : `Còn ${Math.max(0, cap - me.lp)} XP${below}`;
  return (
    <Box data-design="H15.hero" sx={{ ...cardSx, background: `linear-gradient(120deg, ${tint.from} 0, ${t.color.surface} 55%)`, display: "grid", gap: { xs: 2, md: 3 }, gridTemplateColumns: { xs: "1fr", md: "auto minmax(0,460px)" }, justifyContent: "space-between", overflow: "hidden", position: "relative" }}>
      <Box sx={{ alignItems: "center", display: "flex", flexDirection: { xs: "column", md: "row" }, gap: phone ? 1 : 2.5, textAlign: { xs: "center", md: "left" } }}>
        <ErgTierCrest division={me.division ?? 4} scale={phone ? 1.4 : 1.8} tier={emblemOf(tier, me.challenger, me.grandmaster) ?? tier}>
          <Avatar sx={{ bgcolor: "primary.main", color: "primary.contrastText", typography: "caption" }}>{getInitials(studentName) || "?"}</Avatar>
        </ErgTierCrest>
        <Box sx={{ display: "grid", gap: { xs: 0.5, md: 1 }, justifyItems: { xs: "center", md: "start" } }}>
          <Typography component="p" data-design="H15.tierName" sx={{ ...t.type.display, color: t.tierTitle[tier], lineHeight: 1.1 }}>{me.challenger || me.grandmaster ? `${me.challenger ? RANK_NAMES.td : RANK_NAMES.dct} · ${me.lp} XP` : rankLpLabel(tier, me.division, me.lp)}</Typography>
          {me.gradeRank ? <Typography sx={{ ...t.type.small, color: "text.secondary" }}>{`#${me.gradeRank} / ${me.gradeSize} ${gradeLabel}`}</Typography> : null}
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, justifyContent: { xs: "center", md: "flex-start" } }}>
            {me.challenger ? <Badge icon={<EmojiEventsRoundedIcon sx={{ fontSize: t.size.iconSm }} />} color="common.white" bg={t.medal.gold}>{me.gradeRank ? `Thách đấu #${me.gradeRank}` : "Thách đấu"}</Badge> : null}
            {me.shieldRemaining > 0 ? <Badge icon={<ShieldRoundedIcon sx={{ fontSize: t.size.iconSm }} />} color={t.statusTint.info.color} bg={t.statusTint.info.bg}>{`Khiên: còn ${me.shieldRemaining} bài không rớt bậc`}</Badge> : null}
          </Box>
        </Box>
      </Box>
      <Box sx={{ alignContent: "center", display: "grid", gap: 2 }}>
        {next ? (
          <Box data-design="H15.segments">
            <Box sx={{ alignItems: "baseline", display: "flex", gap: 1, justifyContent: "space-between", mb: 1 }}>
              <Typography variant="subtitle2">{`Lên ${tierLabel(next.tier, next.division)}`}</Typography>
              <Typography variant="caption" sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>{`${me.lp} / ${cap} XP`}</Typography>
            </Box>
            <TierProgress tier={tier} value={lpProgress(me.lp, tier)} height={12} />
            <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mt: 0.75 }}>{caption}</Typography>
          </Box>
        ) : (
          <Typography sx={{ ...t.type.small, color: "text.secondary" }}>Cao thủ không còn cấp: XP cộng dồn. Top 10 XP của khối được danh hiệu Thách đấu, hạng 11–50 là Đại cao thủ.</Typography>
        )}
        <Cta onDoAssignments={onDoAssignments} />
      </Box>
    </Box>
  );
}

/** Placement games after a reset, the next reset the admin announced, and running or upcoming XP events. */
function RankNotices({ me }: { me: MyRank }) {
  const lines: string[] = [];
  if (me.paused) lines.push("Xếp hạng đang tạm đóng (mùa thi): bảng xếp hạng tạm ẩn, không cộng cũng không trừ XP. Mở lại sẽ không truy thu.");
  if (me.placementRemaining > 0) lines.push(`Đang đấu xếp hạng đầu mùa: còn ${me.placementRemaining} / 5 bài, đã thắng ${me.placementWins} (bài đạt từ 80% câu đúng là thắng).`);
  if (me.nextReset) lines.push(`Reset rank ngày ${formatDateVi(me.nextReset.startsOn)}${me.nextReset.announcement ? `: ${me.nextReset.announcement}` : ""}`);
  for (const event of me.events ?? []) {
    const boost = event.multiplier > 1 ? ` · XP ×${event.multiplier.toLocaleString("vi-VN")}` : "";
    lines.push(`${event.title}${boost} · ${formatDateTimeVi(event.startsAt)} → ${formatDateTimeVi(event.endsAt)}${event.note ? ` · ${event.note}` : ""}`);
  }
  if (!lines.length) return null;
  return (
    <Box data-design="H15.notices" sx={{ ...cardSx, bgcolor: t.statusTint.info.bg, display: "grid", gap: 0.75 }}>
      {lines.map((line) => <Typography key={line} variant="body2" sx={{ color: t.statusTint.info.color }}>{line}</Typography>)}
    </Box>
  );
}

/** "Rank của bạn" (design H15 / RankV2Home): rank and XP, class/grade/system standing, the 11-step ladder with the real frames, the XP history / XP rules tabs and the frames. */
export function RankPage({ accountId, classId, className, studentName, gradeLabel = "khối", onBack, onOpenView, onOpenFrames, onDoAssignments }: RankPageProps) {
  const phone = useMediaQuery(useTheme().breakpoints.down("md"));
  const [tab, setTab] = useState<"history" | "rules">("history");
  const mine = useMyRank(accountId);
  const me = mine.data;
  const history = useMyRankHistory(accountId);
  // Every student has a rank (a new one starts at Gỗ 4, so a null key is that start); a tier this build does not know shows the error.
  const tier = me ? (me.tierKey === null ? "go" : asTier(me.tierKey)) : null;
  return (
    <Box sx={{ display: "grid", gap: 2.5 }}>
      <TierHeader title="Rank của bạn" subtitle={me ? `${me.season.label} · kết thúc ${formatDateVi(me.season.endsOn)}` : undefined} onBack={onBack} />
      {mine.isPending ? <TierLoading /> : mine.isError || !me || !tier ? <TierError onRetry={() => void mine.refetch()} /> : (
        <>
          <RankNotices me={me} />
          <RankedHero me={me} tier={tier} gradeLabel={gradeLabel} phone={phone} studentName={studentName} onDoAssignments={onDoAssignments} />
          {me.paused ? null : <RankCompare accountId={accountId} classId={classId} className={className} gradeLabel={gradeLabel} me={me} onOpenView={onOpenView} />}
          <RankLadder current={tier} challenger={me.challenger} grandmaster={me.grandmaster} division={me.division ?? null} wide={!phone} />
          <Box sx={{ alignItems: "start", display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", md: "1.35fr 1fr" } }}>
            <Box sx={{ display: "grid", gap: 1.5, minWidth: 0 }}>
              <Tabs aria-label="Lịch sử và cách tính XP" onChange={(_, v: "history" | "rules") => setTab(v)} sx={ergChipTabsSx} value={tab}>
                <Tab label="Lịch sử XP" value="history" />
                <Tab label="Cách tính XP" value="rules" />
              </Tabs>
              {tab === "history" ? <RankHistoryCard changes={history.data ?? me.recentChanges} /> : <RankRulesCard />}
            </Box>
            <FramesCard accountId={accountId} studentName={studentName} tier={tier} onOpenFrames={onOpenFrames} />
          </Box>
        </>
      )}
    </Box>
  );
}
