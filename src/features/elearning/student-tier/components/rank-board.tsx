import WorkspacePremiumRoundedIcon from "@mui/icons-material/WorkspacePremiumRounded";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ergMobileDockAnchor } from "@/components/portal/erg-mobile-dock";
import { ErgRankEmblem } from "@/components/erg-mui/erg-tier";
import { ErgRankRing } from "@/components/erg-mui/erg-tier-crest";
import { RANK_NAMES, formatViNumber, tierLabel } from "@/domain/student-tier/tiers";
import type { RankBoardEntry } from "@/features/elearning/student-tier/api/student-tier-api";
import { TierAvatar, TierProgress, cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { asTier, emblemOf, lpProgress } from "@/features/elearning/student-tier/tier-format";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** "Thách đấu", "Đại cao thủ", "Cao thủ", "Bạc 2". */
function rankName(entry: RankBoardEntry) {
  const tier = asTier(entry.tierKey);
  return entry.challenger ? RANK_NAMES.td : entry.grandmaster ? RANK_NAMES.dct : tier ? tierLabel(tier, entry.division) : "";
}

/** A classmate who hid their name (design: "Bạn ẩn tên" with a blank avatar); their emblem and XP still show. */
function Face({ entry, size }: { entry: RankBoardEntry; size: number }) {
  if (!entry.hidden) return <TierAvatar name={entry.name} tier={emblemOf(entry.frameKey, entry.challenger, entry.grandmaster)} size={size} />;
  return <ErgRankRing tier={null} size={size}><Box aria-hidden sx={{ alignItems: "center", border: `1px dashed ${t.color.borderStrong}`, borderRadius: "50%", color: "text.secondary", display: "flex", flexShrink: 0, height: size, justifyContent: "center", typography: "subtitle2", width: size }}>?</Box></ErgRankRing>;
}

const nameOf = (entry: RankBoardEntry) => (entry.hidden ? "Bạn ẩn tên" : entry.isViewer ? `${entry.name} (bạn)` : entry.name);
const nameSx = (entry: RankBoardEntry) => ({ color: entry.isViewer ? "primary.main" : entry.hidden ? "text.secondary" : "text.primary", fontStyle: entry.hidden ? "italic" : undefined });

type Place = "class" | "school";
/** Under the name: the class, or school · class on a board spanning schools. */
const where = (entry: RankBoardEntry, place?: Place) => (place ? [place === "school" ? entry.schoolName : null, entry.className].filter(Boolean).join(" · ") : "");

// Second, first, third from left to right; first is taller and crowned.
const PLACES = [
  { index: 1, avatar: { xs: 40, md: 56 }, plinth: { xs: 36, md: 56 } },
  { index: 0, avatar: { xs: 48, md: 72 }, plinth: { xs: 52, md: 80 } },
  { index: 2, avatar: { xs: 40, md: 56 }, plinth: { xs: 28, md: 40 } },
] as const;

function Podium({ top, phone, place }: { top: readonly RankBoardEntry[]; phone: boolean; place?: Place }) {
  return (
    <Box data-design="RankV2.podium" sx={{ alignItems: "end", display: "grid", gap: { xs: 1, md: 2 }, gridTemplateColumns: "1fr 1.15fr 1fr", maxWidth: 640, mx: "auto", width: "100%" }}>
      {PLACES.map(({ index, avatar, plinth }) => {
        const entry = top[index];
        if (!entry) return <Box key={index} />;
        const emblem = emblemOf(entry.tierKey, entry.challenger, entry.grandmaster);
        const look = t.podium.ranks[index];
        const size = phone ? avatar.xs : avatar.md;
        return (
          <Box key={entry.studentId} aria-current={entry.isViewer ? "true" : undefined} sx={{ alignItems: "center", display: "flex", flexDirection: "column", gap: 0.5, minWidth: 0, textAlign: "center" }}>
            {index === 0 ? <WorkspacePremiumRoundedIcon aria-hidden sx={{ color: t.medal.gold, height: { xs: 26, md: 36 }, width: { xs: 26, md: 36 } }} /> : null}
            <Face entry={entry} size={size} />
            {emblem ? <ErgRankEmblem tier={emblem} size={phone ? 22 : 30} /> : null}
            <Typography noWrap variant="subtitle2" sx={{ ...nameSx(entry), maxWidth: "100%" }}>{nameOf(entry)}</Typography>
            {!phone && where(entry, place) ? <Typography noWrap variant="caption" sx={{ color: "text.secondary", maxWidth: "100%" }}>{where(entry, place)}</Typography> : null}
            <Typography variant={phone ? "subtitle2" : "h6"} sx={{ fontVariantNumeric: "tabular-nums" }}>{`${formatViNumber(entry.lp)} XP`}</Typography>
            <Box sx={{ alignItems: "flex-start", background: look.face, borderRadius: "6px 6px 0 0", color: look.ink, display: "flex", height: plinth, justifyContent: "center", mt: 0.5, pt: 0.5, typography: phone ? "h6" : "h4", width: "100%" }}>{entry.rank}</Box>
          </Box>
        );
      })}
    </Box>
  );
}

function BoardRow({ entry, phone, place }: { entry: RankBoardEntry; phone: boolean; place?: Place }) {
  const tier = asTier(entry.tierKey);
  const emblem = emblemOf(entry.tierKey, entry.challenger, entry.grandmaster);
  const detail = [rankName(entry), where(entry, place)].filter(Boolean).join(" · ");
  return (
    <Box
      component="li"
      aria-current={entry.isViewer ? "true" : undefined}
      data-viewer={entry.isViewer || undefined}
      sx={{
        alignItems: "center", bgcolor: entry.isViewer ? t.color.primarySofter : t.color.surface, borderLeft: `4px solid ${entry.isViewer ? t.color.primary : "transparent"}`, borderTop: 1, borderTopColor: t.color.divider,
        display: "grid", gap: { xs: 1, md: 1.5 }, gridTemplateColumns: { xs: "24px 26px 56px minmax(0,1fr) auto", md: "32px 34px 60px minmax(0,1fr) 120px" }, pl: { xs: 1, md: 1.5 }, pr: { xs: 1.5, md: 2 }, py: 0.5,
        // The viewer's row stays at the bottom of the screen while it is scrolled out of view below.
        ...(entry.isViewer ? { bottom: { xs: ergMobileDockAnchor(0), md: 0 }, boxShadow: `0 -1px 0 ${t.color.divider}`, position: "sticky", zIndex: 1 } : {}),
      }}
    >
      <Typography variant="subtitle2" sx={{ color: "text.secondary", fontVariantNumeric: "tabular-nums", textAlign: "right" }}>{entry.rank}</Typography>
      {emblem ? <ErgRankEmblem tier={emblem} size={26} /> : <span />}
      <Face entry={entry} size={phone ? 26 : 28} />
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap variant="subtitle2" sx={nameSx(entry)}>{nameOf(entry)}</Typography>
        <Typography noWrap variant="caption" sx={{ color: "text.secondary", display: "block" }}>{detail}</Typography>
      </Box>
      <Box sx={{ display: "grid", gap: 0.5, justifyItems: "end" }}>
        <Typography variant="subtitle2" sx={{ fontVariantNumeric: "tabular-nums", fontWeight: "fontWeightBold", whiteSpace: "nowrap" }}>{`${formatViNumber(entry.lp)} XP`}</Typography>
        {tier && tier !== "ct" ? <Box sx={{ display: { xs: "none", sm: "block" }, width: 96 }}><TierProgress tier={tier} value={lpProgress(entry.lp, tier)} height={4} /></Box> : null}
      </Box>
    </Box>
  );
}

/**
 * Rank board (design RankV2Board): the top 3 on a podium, then one row per student with emblem, framed avatar,
 * rank, XP and a thin bar toward the next division. The viewer's row is highlighted and sticks to the bottom.
 * `place` adds the class (grade board) or school · class (system board) under each name.
 */
export function RankBoard({ entries, label, phone, place }: { entries: readonly RankBoardEntry[]; label: string; phone: boolean; place?: Place }) {
  const top = entries.filter((entry) => entry.rank <= 3).slice(0, 3);
  const rest = entries.filter((entry) => !top.includes(entry));
  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      {top.length ? <Podium top={top} phone={phone} place={place} /> : null}
      {rest.length ? (
        <Box component="ol" aria-label={label} sx={{ ...cardSx, listStyle: "none", m: 0, p: 0, "& > li:first-of-type": { borderTop: 0, borderTopLeftRadius: `${t.radius.card}px`, borderTopRightRadius: `${t.radius.card}px` }, "& > li:last-of-type": { borderBottomLeftRadius: `${t.radius.card}px`, borderBottomRightRadius: `${t.radius.card}px` } }}>
          {rest.map((entry) => <BoardRow key={entry.studentId} entry={entry} phone={phone} place={place} />)}
        </Box>
      ) : null}
    </Box>
  );
}
