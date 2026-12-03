import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import visuallyHidden from "@mui/utils/visuallyHidden";

import { ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgTierEmblem } from "@/components/erg-mui/erg-tier";
import { TIER_DIVISIONS, TIER_KEYS, TIER_NAMES, type TierKey } from "@/domain/student-tier/tiers";
import { TierAvatar, TierError, cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { useMyFrames } from "@/features/elearning/student-tier/components/use-student-tier";
import { currentFrameYear } from "@/features/elearning/student-tier/tier-format";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** The 4 divisions of a tier as pills, lowest first; the student's own division is filled. */
function DivisionPills({ tier, current }: { tier: TierKey; current: number | null }) {
  return (
    <Box sx={{ display: "flex", gap: 0.375, justifyContent: { xs: "flex-start", md: "center" } }}>
      {TIER_DIVISIONS.map((d) => (
        <Box component="span" key={d} aria-current={d === current ? "step" : undefined} sx={{ bgcolor: d === current ? t.tierLine[tier] : "transparent", border: 1, borderColor: d === current ? t.tierLine[tier] : t.color.border, borderRadius: `${t.radius.chip}px`, color: d === current ? t.color.surface : "text.secondary", minWidth: 20, px: 0.5, textAlign: "center", typography: "caption" }}>{d}</Box>
      ))}
    </Box>
  );
}

/** 8 tiers × 4 divisions (Cao thủ has none); `current` null = still in placement. */
export function RankLadder({ current, division, studentName, wide }: { current: TierKey | null; division: number | null; studentName: string; wide: boolean }) {
  const at = current ? TIER_KEYS.indexOf(current) : -1;
  return (
    <Box component="section" aria-label="8 bậc trong mùa" sx={wide ? cardSx : undefined}>
      {wide ? (
        <Box sx={{ alignItems: "baseline", display: "flex", flexWrap: "wrap", justifyContent: "space-between", mb: 2.5 }}>
          <Typography variant="h6">8 bậc · mỗi bậc 4 cấp</Typography>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>Cấp 4 thấp nhất, cấp 1 cao nhất · mỗi bậc mở một khung viền</Typography>
        </Box>
      ) : <Typography variant="overline" sx={{ color: "text.secondary", display: "block", mb: 1 }}>8 bậc · mỗi bậc 4 cấp</Typography>}
      <Box component="ol" sx={{ ...(wide ? {} : { ...cardSx, overflow: "hidden", p: 0, "& > li:not(:first-of-type)": { borderBottom: 1, borderColor: t.color.divider } }), display: "flex", flexDirection: { xs: "column-reverse", md: "row" }, gap: { md: 1 }, listStyle: "none", m: 0, p: 0, position: "relative" }}>
        <Box aria-hidden data-design="H15.connector" sx={{ background: current ? `linear-gradient(90deg, ${t.tierLine[current]} 0 ${((at + 0.5) / TIER_KEYS.length) * 100}%, ${t.color.divider} 0)` : t.color.divider, borderRadius: `${t.radius.chip}px`, display: { xs: "none", md: "block" }, height: 4, left: "6%", position: "absolute", right: "6%", top: 34 }} />
        {TIER_KEYS.map((key, i) => {
          const past = i < at;
          const here = i === at;
          return (
            <Box component="li" key={key} sx={{ alignItems: "center", position: "relative", bgcolor: { xs: here ? t.tierTint[key].from : "transparent", md: "transparent" }, display: "flex", flex: 1, flexDirection: { xs: "row", md: "column" }, gap: { xs: 1.5, md: 0.75 }, minHeight: { xs: 60, md: 0 }, minWidth: 0, px: { xs: 2, md: 0.25 }, py: { xs: 1, md: 0 }, textAlign: { xs: "left", md: "center" } }}>
              <Box sx={{ filter: i > at ? "grayscale(.85)" : undefined, opacity: i > at ? 0.5 : 1 }}><ErgTierEmblem tier={key} size={wide ? 64 : 34} /></Box>
              <Box sx={{ display: "grid", flex: { xs: 1, md: "none" }, gap: 0.5, minWidth: 0 }}>
                <Typography variant="subtitle2" sx={{ color: here ? t.tierTitle[key] : "text.primary", fontWeight: "fontWeightBold" }}>{TIER_NAMES[key]}</Typography>
                {key === "ct" ? <Typography variant="caption" sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>LP không giới hạn</Typography> : <DivisionPills tier={key} current={here ? division : null} />}
              </Box>
              <Box sx={{ alignItems: "center", display: "flex", flexDirection: { xs: "row", md: "column" }, gap: 0.75 }}>
                <Box sx={i > at ? { filter: "grayscale(.85)", opacity: 0.5 } : undefined}><TierAvatar name={studentName} tier={key} size={wide ? 30 : 26} /></Box>
                {here ? (
                  <Box component="span" sx={{ bgcolor: "primary.main", borderRadius: `${t.radius.chip}px`, color: "primary.contrastText", px: 1, typography: "caption" }}>Bạn ở đây</Box>
                ) : (
                  <Typography variant="caption" sx={{ alignItems: "center", color: past ? "success.main" : "text.secondary", display: "inline-flex", gap: 0.5 }}>
                    {past ? <CheckCircleRoundedIcon sx={{ fontSize: t.size.iconSm }} /> : <LockOutlinedIcon sx={{ fontSize: t.size.iconSm }} />}
                    <Box component="span" sx={{ ...(wide ? {} : visuallyHidden) }}>{past ? "Đã qua" : "Chưa tới"}</Box>
                  </Typography>
                )}
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

export function FramesCard({ accountId, studentName, tier, onOpenFrames }: { accountId: string; studentName: string; tier: TierKey | null; onOpenFrames?: () => void }) {
  const frames = useMyFrames(accountId);
  const year = currentFrameYear(frames.data?.frames ?? [], tier);
  return (
    <Box sx={cardSx}>
      <Box sx={{ alignItems: "center", display: "flex", justifyContent: "space-between", mb: 2 }}>
        <Typography variant="h6">Khung viền của bạn</Typography>
        <Button endIcon={<ChevronRightRoundedIcon />} onClick={onOpenFrames} size="small" sx={{ mr: -1 }} variant="text">Đổi khung</Button>
      </Box>
      {frames.isPending ? <ErgSkeleton aria-busy="true" height={200} /> : frames.isError ? <TierError onRetry={() => void frames.refetch()} /> : (
      <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
        {TIER_KEYS.map((key) => {
          const frame = frames.data?.frames.find((f) => f.tierKey === key);
          const using = frames.data?.selected === key;
          return (
            <Box key={key} sx={{ alignItems: "center", border: 1, borderColor: using ? "primary.main" : t.color.border, borderRadius: `${t.radius.card}px`, display: "grid", gap: 0.75, justifyItems: "center", px: 0.75, py: 1.5 }}>
              <TierAvatar name={studentName} tier={key} size={34} muted={!frame?.unlocked} />
              <Typography variant="caption" sx={{ fontWeight: "fontWeightBold" }}>{TIER_NAMES[key]}</Typography>
              <Typography variant="caption" sx={{ color: using ? "primary.main" : "text.secondary" }}>{using ? "Đang dùng" : frame?.unlocked ? (frame.schoolYear && year && frame.schoolYear !== year ? `Khóa ${frame.schoolYear}` : "Đã mở") : `Bậc ${TIER_NAMES[key]}`}</Typography>
            </Box>
          );
        })}
      </Box>
      )}
    </Box>
  );
}
