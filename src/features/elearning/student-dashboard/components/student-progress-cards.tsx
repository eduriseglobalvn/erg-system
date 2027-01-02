import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import LocalFireDepartmentRoundedIcon from "@mui/icons-material/LocalFireDepartmentRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { formatViNumber } from "@/domain/student-tier/tiers";
import { boardCardSx } from "@/features/elearning/student-dashboard/components/student-assignment-parts";
import type { StudentSidebarData } from "@/features/elearning/student-dashboard/hooks/use-student-sidebar-data";
import { streakWeek } from "@/features/elearning/student-pet/pet-model";
import { TierProgress } from "@/features/elearning/student-tier/components/tier-parts";
import { lpProgress } from "@/features/elearning/student-tier/tier-format";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** The days in a row with a hand-in, and the last 7 days one by one when the server lists them. */
function StreakCard({ data }: { data: StudentSidebarData }) {
  const days = data.streakDays;
  if (days === null) return null;
  return (
    <Box data-design="streak-card" sx={{ ...boardCardSx, p: 2 }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.25 }}>
        <Box aria-hidden sx={{ alignItems: "center", bgcolor: t.fireTint.chip, borderRadius: `${t.radius.control}px`, color: t.fireTint.icon, display: "flex", flexShrink: 0, height: 40, justifyContent: "center", width: 40 }}><LocalFireDepartmentRoundedIcon /></Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h2" variant="subtitle1">{days ? `${formatViNumber(days)} ngày liền` : "Chưa có chuỗi ngày"}</Typography>
          <Typography color="textSecondary" component="p" variant="caption">{data.streakNudge ?? (days ? "Nộp bài đều để giữ chuỗi" : "Nộp 1 bài để bắt đầu chuỗi")}</Typography>
        </Box>
      </Box>
      {data.handInDays ? (
        <Box component="ul" sx={{ display: "grid", gap: 0.5, gridTemplateColumns: "repeat(7, minmax(0, 1fr))", listStyle: "none", m: 0, mt: 1.5, p: 0 }}>
          {streakWeek(data.handInDays).map((d) => (
            <Box aria-label={`${d.label}: ${d.done ? "có nộp bài" : "chưa nộp bài"}`} component="li" key={d.day} sx={{ display: "grid", gap: 0.5, justifyItems: "center" }}>
              <Box aria-hidden sx={{ alignItems: "center", bgcolor: d.done ? t.fireTint.icon : d.today ? "transparent" : t.color.divider, border: 2, borderColor: d.done || d.today ? t.fireTint.icon : t.color.divider, borderRadius: "50%", color: "common.white", display: "flex", height: 28, justifyContent: "center", width: 28 }}>
                {d.done ? <CheckRoundedIcon sx={{ fontSize: t.size.iconSm }} /> : null}
              </Box>
              <Typography aria-hidden sx={{ color: d.today ? t.fireTint.ink : "text.secondary", fontWeight: d.today ? "fontWeightBold" : undefined }} variant="caption">{d.label}</Typography>
            </Box>
          ))}
        </Box>
      ) : null}
    </Box>
  );
}

/** Rank, XP of the current division and place in the grade; opens «Rank». */
function RankCard({ data, onOpen }: { data: StudentSidebarData; onOpen: () => void }) {
  if (!data.tier) return null;
  const crest = data.challenger ? "td" : data.grandmaster ? "dct" : data.tier;
  return (
    <ButtonBase data-design="rank-card" onClick={onOpen} sx={{ ...boardCardSx, alignItems: "center", display: "flex", gap: 1.5, justifyContent: "stretch", p: 2, textAlign: "left", width: "100%", "&:hover": { bgcolor: t.color.surfaceMuted } }}>
      <Box alt="" component="img" src={`/rank-frames/crest-${crest}.webp`} sx={{ flexShrink: 0, height: 52, objectFit: "contain", width: 64 }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="p" sx={{ color: t.tierTitle[data.tier] }} variant="subtitle1">{data.rankLabel}</Typography>
        {data.xp?.cap ? <Box sx={{ my: 0.75 }}><TierProgress height={8} tier={data.tier} value={lpProgress(data.xp.have, data.tier)} /></Box> : null}
        <Typography color="textSecondary" component="p" variant="caption">
          {[data.xp?.cap ? `Còn ${formatViNumber(Math.max(0, data.xp.cap - data.xp.have))} XP để đầy cấp` : "", data.rank ? `hạng ${data.rank} trong khối` : ""].filter(Boolean).join(" · ")}
        </Typography>
      </Box>
      <ChevronRightRoundedIcon sx={{ color: "text.secondary", flexShrink: 0 }} />
    </ButtonBase>
  );
}

/** Streak and rank on Tổng quan. Each card is left out while its figures are off or failed to load. */
export function StudentProgressCards({ data, onOpenRank }: { data: StudentSidebarData; onOpenRank: () => void }) {
  return (
    <>
      <StreakCard data={data} />
      <RankCard data={data} onOpen={onOpenRank} />
    </>
  );
}
