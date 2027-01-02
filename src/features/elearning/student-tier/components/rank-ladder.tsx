import { useEffect, useRef } from "react";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import { ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { RANK_NAMES, TIER_DIVISIONS, TIER_KEYS, TIER_NAMES, divisionXp, type TierKey } from "@/domain/student-tier/tiers";
import { TierAvatar, TierError, cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { useMyFrames } from "@/features/elearning/student-tier/components/use-student-tier";
import { currentFrameYear } from "@/features/elearning/student-tier/tier-format";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** The 4 divisions of a tier as pills, lowest first; the student's own division is filled. */
function DivisionPills({ tier, current }: { tier: TierKey; current: number | null }) {
  return (
    <Box sx={{ display: "flex", gap: 0.25, justifyContent: "center" }}>
      {TIER_DIVISIONS.map((d) => (
        <Box component="span" key={d} aria-current={d === current ? "step" : undefined} sx={{ bgcolor: d === current ? t.tierLine[tier] : "transparent", border: 1, borderColor: d === current ? t.tierLine[tier] : t.color.border, borderRadius: `${t.radius.chip}px`, color: d === current ? "common.white" : "text.secondary", minWidth: 19, px: 0.25, textAlign: "center", typography: "caption" }}>{d}</Box>
      ))}
    </Box>
  );
}

const STEPS = [...TIER_KEYS, "dct", "td"] as const;
type Step = (typeof STEPS)[number];

/** "N XP / cấp" under each tier; Cao thủ is uncapped Đại cao thủ and Thách đấu are seats 11-50 and 1-10 of the grade. */
function StepRule({ step, division, here }: { step: Step; division: number | null; here: boolean }) {
  if (step === "td") return <Typography variant="caption" sx={{ color: "text.secondary" }}>Top 10 Cao thủ của khối</Typography>;
  if (step === "dct") return <Typography variant="caption" sx={{ color: "text.secondary" }}>Cao thủ hạng 11–50 của khối</Typography>;
  if (step === "ct") return <Typography variant="caption" sx={{ color: "text.secondary" }}>XP không giới hạn · so toàn hệ thống</Typography>;
  return (
    <>
      <DivisionPills tier={step} current={here ? division : null} />
      <Typography variant="caption" sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>{`${divisionXp(step)} XP / cấp`}</Typography>
    </>
  );
}

/** 9 tiers × 4 divisions (Cao thủ has none), then Đại cao thủ and Thách đấu; `current` null = rank not loaded. A phone swipes the strip sideways, opened at the student's own tier. */
export function RankLadder({ current, challenger = false, grandmaster = false, division, wide }: { current: TierKey | null; challenger?: boolean; grandmaster?: boolean; division: number | null; wide: boolean }) {
  const at = current ? STEPS.indexOf(challenger ? "td" : grandmaster ? "dct" : current) : -1;
  const line = (key: Step): TierKey => (key === "td" || key === "dct" ? "ct" : key);
  const strip = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const list = strip.current;
    const here = list?.querySelector<HTMLElement>("[aria-current=true]");
    // The list alone is moved: scrollIntoView would also scroll the page.
    if (list && here) list.scrollLeft = here.offsetLeft - (list.clientWidth - here.offsetWidth) / 2;
  }, [at, wide]);
  return (
    <Box component="section" aria-label="11 bậc trong mùa" sx={{ ...cardSx, overflow: "hidden" }}>
      <Box sx={{ alignItems: "baseline", display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between", mb: 1.5 }}>
        <Typography component="h2" variant="subtitle1">11 bậc · mỗi bậc 4 cấp</Typography>
        <Typography variant="caption" sx={{ color: "text.secondary" }}>{wide ? "Cấp 4 thấp nhất, cấp 1 cao nhất · bậc càng cao càng cần nhiều XP mỗi cấp" : "Vuốt để xem"}</Typography>
      </Box>
      <Box component="ol" ref={strip} tabIndex={wide ? undefined : 0} sx={{ display: "flex", gap: { xs: 1, md: 0.5 }, listStyle: "none", m: 0, mx: { xs: -2, md: 0 }, overflowX: { xs: "auto", md: "visible" }, p: 0, position: "relative", px: { xs: 2, md: 0 }, scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
        {STEPS.map((key, i) => {
          const past = i < at;
          const here = i === at;
          const look = line(key);
          return (
            <Box component="li" key={key} aria-current={here || undefined} sx={{ alignItems: "center", bgcolor: here ? t.tierTint[look].from : undefined, border: 2, borderColor: here ? t.tierLine[look] : "transparent", borderRadius: `${t.radius.card}px`, display: "flex", flex: { xs: "0 0 124px", md: 1 }, flexDirection: "column", gap: 0.5, minWidth: 0, px: 0.25, py: 1, textAlign: "center" }}>
              <Box alt="" component="img" src={`/rank-frames/crest-${key}.webp`} sx={{ filter: i > at ? "grayscale(1)" : undefined, height: 48, maxWidth: "100%", objectFit: "contain", opacity: i > at ? 0.45 : 1, width: 64 }} />
              <Typography variant="subtitle2" sx={{ color: here ? t.tierTitle[look] : "text.primary" }}>{RANK_NAMES[key]}</Typography>
              <StepRule step={key} division={division} here={here} />
              {here ? (
                <Box component="span" sx={{ bgcolor: "primary.main", borderRadius: `${t.radius.chip}px`, color: "primary.contrastText", mt: "auto", px: 1, typography: "caption" }}>Bạn ở đây</Box>
              ) : (
                <Typography variant="caption" sx={{ alignItems: "center", color: past ? "success.main" : "text.secondary", display: "inline-flex", gap: 0.5, mt: "auto" }}>
                  {past ? <CheckCircleRoundedIcon sx={{ fontSize: t.size.iconSm }} /> : <LockOutlinedIcon sx={{ fontSize: t.size.iconSm }} />}
                  {past ? "Đã qua" : "Chưa tới"}
                </Typography>
              )}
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
              <TierAvatar name={studentName} tier={key} size={28} muted={!frame?.unlocked} />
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
