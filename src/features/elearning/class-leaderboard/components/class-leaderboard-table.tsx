import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import LocalFireDepartmentRoundedIcon from "@mui/icons-material/LocalFireDepartmentRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { alpha, useTheme } from "@mui/material/styles";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgRankEmblem } from "@/components/erg-mui/erg-tier";
import { ErgRankRing } from "@/components/erg-mui/erg-tier-crest";
import { formatViNumber } from "@/domain/student-tier/tiers";
import { emblemOf, rankNameOf } from "@/features/elearning/student-tier/tier-format";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import type { ClassLeaderboardEntry } from "@/features/elearning/class-leaderboard/api/class-leaderboard-api";
import { getInitials } from "@/features/elearning/student-dashboard/utils/student-dashboard-workspace-utils";

const t = ergEnterpriseTokens;

export function medalColor(rank: number | null | undefined) {
  return rank === 1 ? t.medal.gold : rank === 2 ? t.medal.silver : rank === 3 ? t.medal.bronze : undefined;
}

export function StreakDays({ days }: { days: number }) {
  if (!days) return <Typography component="span" variant="body2" sx={{ color: "text.secondary" }}>—</Typography>;
  return (
    <Stack component="span" direction="row" spacing={0.25} sx={{ alignItems: "center", color: t.color.warning, display: "inline-flex" }}>
      <LocalFireDepartmentRoundedIcon fontSize="small" />
      <Typography component="span" variant="body2" sx={{ color: "text.primary" }}>{`${days} ngày`}</Typography>
    </Stack>
  );
}

/** Up/down versus the previous period; "—" when there is nothing to compare. */
export function RankChange({ change }: { change: number | null | undefined }) {
  if (!change) return <Typography component="span" variant="body2" sx={{ color: "text.secondary" }}>—</Typography>;
  const up = change > 0;
  return (
    <Stack
      aria-label={up ? `Lên ${change} hạng` : `Xuống ${-change} hạng`}
      component="span"
      direction="row"
      sx={{ alignItems: "center", color: up ? "success.main" : "error.main", display: "inline-flex" }}
    >
      {up ? <ArrowUpwardRoundedIcon fontSize="small" /> : <ArrowDownwardRoundedIcon fontSize="small" />}
      <Typography component="span" variant="body2" sx={{ color: "inherit" }}>{Math.abs(change)}</Typography>
    </Stack>
  );
}

/** Rank over the XP in the division: what the board is ordered by. A student without a visible tier keeps the season's XP. */
export function RankCell({ entry }: { entry: ClassLeaderboardEntry }) {
  const name = rankNameOf(entry);
  return (
    <Box sx={{ minWidth: 0, textAlign: "right" }}>
      {name ? <Typography noWrap variant="subtitle2">{name}</Typography> : null}
      <Typography noWrap variant="caption" sx={{ color: "text.secondary", display: "block", fontVariantNumeric: "tabular-nums" }}>{`${formatViNumber(name ? entry.lp ?? 0 : entry.xp)} XP`}</Typography>
    </Box>
  );
}

const COLUMNS = "36px 44px 64px minmax(0,1.2fr) minmax(0,1.6fr) 96px";
const PHONE_ROWS = 5;
const WEB_ROWS = 10;

/** Dashed line above the first row outside the podium: how much XP it takes to get on it. */
function TopThreeLine({ xp }: { xp: number }) {
  return (
    <Box aria-hidden sx={{ alignItems: "center", borderTop: 1, borderColor: t.color.divider, color: "text.secondary", display: "flex", gap: 1.25, px: 2.5, py: 0.75, typography: "caption" }}>
      <span>{`Còn ${formatViNumber(xp)} XP để vào top 3`}</span>
      <Box sx={{ borderTop: `1px dashed ${t.color.borderStrong}`, flex: 1 }} />
    </Box>
  );
}

const rowSx = (viewer: boolean) => ({ alignItems: "center", bgcolor: viewer ? t.color.primarySofter : "transparent", borderLeft: `4px solid ${viewer ? t.color.primary : "transparent"}`, borderTop: 1, borderColor: t.color.divider, display: "grid" }) as const;
const initialsSx = { bgcolor: t.color.primarySofter, color: t.statusTint.info.color, typography: "caption" } as const;

const XP_BAR = `linear-gradient(90deg, ${t.color.primarySoft}, ${t.color.primary})`;

/** `vivid` (teacher board): medal-tinted top 3, coloured XP bar; the student board keeps design H08. */
function BoardRow({ entry, top, vivid }: { entry: ClassLeaderboardEntry; top: number; vivid: boolean }) {
  const name = entry.studentName || "Học sinh";
  const medal = medalColor(entry.rank);
  const emblem = emblemOf(entry.tierKey, entry.challenger, entry.grandmaster);
  const tint = vivid && medal && !entry.isViewer ? { bgcolor: alpha(medal, 0.08) } : null;
  return (
    <Box
      aria-current={entry.isViewer ? "true" : undefined}
      role="listitem"
      sx={{ ...rowSx(entry.isViewer), ...tint, gap: 1.5, gridTemplateColumns: COLUMNS, minHeight: 62, px: 2, py: 0.5, transition: `background-color ${t.motion.duration.fast}ms`, "&:hover": { bgcolor: entry.isViewer ? t.color.primarySofter : t.color.surfaceSubtle } }}
    >
      <Box sx={{ bgcolor: entry.isViewer ? "primary.main" : medal ?? t.color.surfaceSubtle, borderRadius: "50%", color: entry.isViewer || medal ? "primary.contrastText" : "text.primary", display: "grid", height: 32, placeItems: "center", typography: "subtitle2", width: 32 }}>{entry.rank ?? "—"}</Box>
      <RankChange change={entry.rankChange} />
      <ErgRankRing tier={emblemOf(entry.frameKey, entry.challenger, entry.grandmaster)} size={30}>
        <Avatar sx={{ ...initialsSx, height: 30, width: 30 }}>{getInitials(name)}</Avatar>
      </ErgRankRing>
      <Box sx={{ minWidth: 0 }}>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", minWidth: 0 }}>
          {emblem ? <ErgRankEmblem tier={emblem} size={18} /> : null}
          <Typography noWrap variant="subtitle2">{name}</Typography>
          {entry.isViewer ? <Box component="span" sx={{ bgcolor: "primary.main", borderRadius: `${t.radius.chip}px`, color: "primary.contrastText", px: 1, typography: "caption" }}>Bạn</Box> : null}
        </Stack>
        <StreakDays days={entry.streakDays} />
      </Box>
      <Box aria-hidden sx={{ bgcolor: t.color.divider, borderRadius: `${t.radius.chip}px`, height: vivid ? 10 : 8, overflow: "hidden" }}>
        <Box sx={{ background: entry.isViewer ? t.color.primary : vivid ? medal ?? XP_BAR : t.color.primarySoft, borderRadius: "inherit", height: "100%", transition: `width ${t.motion.duration.slow}ms`, width: `${top > 0 ? Math.max(2, Math.round((entry.standing / top) * 100)) : 0}%` }} />
      </Box>
      <RankCell entry={entry} />
    </Box>
  );
}

/** Phone row (design H03b): rank, avatar in its rank frame, name with streak, tier with XP and the change arrow. */
function PhoneRow({ entry }: { entry: ClassLeaderboardEntry }) {
  const name = `${entry.studentName || "Học sinh"}${entry.isViewer ? " (bạn)" : ""}`;
  const change = entry.rankChange ?? 0;
  const emblem = emblemOf(entry.tierKey, entry.challenger, entry.grandmaster);
  const Arrow = change > 0 ? ArrowUpwardRoundedIcon : change < 0 ? ArrowDownwardRoundedIcon : RemoveRoundedIcon;
  return (
    <Box aria-current={entry.isViewer ? "true" : undefined} role="listitem" sx={{ ...rowSx(entry.isViewer), gap: 1, gridTemplateColumns: "24px auto minmax(0,1fr) auto 20px", minHeight: 66, px: 1.5, py: 0.5 }}>
      <Typography component="span" variant="subtitle2" sx={{ fontVariantNumeric: "tabular-nums", textAlign: "center" }}>{entry.rank ?? "—"}</Typography>
      <ErgRankRing tier={emblemOf(entry.frameKey, entry.challenger, entry.grandmaster)} size={26}>
        <Avatar sx={{ ...initialsSx, height: 26, width: 26 }}>{getInitials(entry.studentName || "Học sinh")}</Avatar>
      </ErgRankRing>
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ alignItems: "center", display: "flex", gap: 0.5, minWidth: 0 }}>
          {emblem ? <ErgRankEmblem tier={emblem} size={16} /> : null}
          <Typography noWrap variant="subtitle2">{name}</Typography>
        </Box>
        <StreakDays days={entry.streakDays} />
      </Box>
      <RankCell entry={entry} />
      <Arrow aria-label={change > 0 ? `Lên ${change} hạng` : change < 0 ? `Xuống ${-change} hạng` : "Giữ hạng"} role="img" sx={{ color: change > 0 ? "success.main" : change < 0 ? "error.main" : "text.secondary", fontSize: t.size.iconMd }} />
    </Box>
  );
}

type TableProps = {
  entries: readonly ClassLeaderboardEntry[];
  /** Full class size when `entries` is only a slice; feeds the "Hiện N / M bạn" footer. */
  total?: number;
  /** Leave out ranks 1-3 (the arena above shows them) and give the card its "Bảng xếp hạng" header. */
  skipPodium?: boolean;
  /** Adds the "Xem cả lớp" link to the footer. */
  onOpenAll?: () => void;
  /** Every row, no top-10 / phone-5 cut (teacher view). */
  all?: boolean;
};

/** XP board (design H08 / H03b): rank, change, avatar, name with streak, XP bar relative to rank 1, tier and XP; the phone gets the compact list. */
export function ClassLeaderboardTable({ entries, total, skipPodium = false, onOpenAll, all = false }: TableProps) {
  const phone = useMediaQuery(useTheme().breakpoints.down("sm"));
  const top = entries.reduce((max, entry) => Math.max(max, entry.standing), 0);
  const me = entries.find((entry) => entry.isViewer);
  const third = entries.find((entry) => entry.rank === 3);
  const toPodium = me?.rank != null && me.rank > 3 && third ? Math.max(1, third.standing - me.standing) : null;
  const hasPodium = skipPodium && entries.some((entry) => entry.rank != null && entry.rank <= 3);
  // Top ten of the class; the viewer's own row stays visible when they rank lower.
  const page = skipPodium && !all ? entries.slice(0, WEB_ROWS) : entries;
  const viewer = entries.find((entry) => entry.isViewer && entry.rank != null);
  const withViewer = viewer && !page.includes(viewer) ? [...page, viewer] : page;
  const shown = hasPodium ? withViewer.filter((entry) => entry.rank == null || entry.rank > 3) : withViewer;
  const rows = phone && !all ? shown.slice(0, PHONE_ROWS) : shown;
  const lineAt = !phone && toPodium != null ? rows.findIndex((entry) => entry.rank != null && entry.rank > 3) : -1;
  return (
    <Box aria-label="Bảng thi đua" sx={{ bgcolor: "background.paper", border: 1, borderColor: t.color.divider, borderRadius: `${t.radius.card}px`, overflow: "hidden" }}>
      {skipPodium && !phone ? (
        <Box sx={{ alignItems: "center", display: "flex", justifyContent: "space-between", px: 2.5, pb: 1.5, pt: 2 }}>
          <Typography component="h2" variant="h6">Bảng xếp hạng</Typography>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>Thanh = tổng XP qua các bậc, so với bạn dẫn đầu</Typography>
        </Box>
      ) : null}
      <Box role="list">
        {rows.map((entry, index) => (
          <div key={entry.studentId || index}>
            {index === lineAt && toPodium != null ? <TopThreeLine xp={toPodium} /> : null}
            {phone ? <PhoneRow entry={entry} /> : <BoardRow entry={entry} top={top} vivid={all} />}
          </div>
        ))}
      </Box>
      <Box sx={{ alignItems: "center", borderTop: phone ? undefined : 1, borderColor: t.color.divider, color: "text.secondary", display: "flex", justifyContent: "space-between", px: phone ? 0.5 : 2.5, py: phone ? 0 : 1.25, typography: "caption" }}>
        {phone ? null : <span>{`Hiện ${withViewer.length} / ${Math.max(total ?? 0, withViewer.length)} bạn`}</span>}
        {onOpenAll ? <ErgButton size="small" variant="text" trailingIcon={<ChevronRightRoundedIcon />} onClick={onOpenAll}>Xem cả lớp</ErgButton> : null}
      </Box>
    </Box>
  );
}
