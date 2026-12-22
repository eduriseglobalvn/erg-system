import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { alpha, useTheme } from "@mui/material/styles";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgRankEmblem } from "@/components/erg-mui/erg-tier";
import { TIER_NAMES, divisionXp, tierLabel, type TierKey } from "@/domain/student-tier/tiers";
import { studentTierKeys, type RankLpChange, type RankMove } from "@/features/elearning/student-tier/api/student-tier-api";
import { TierAvatar, cardSx } from "@/features/elearning/student-tier/components/tier-parts";
import { useAcknowledgeRankMove, useMyRank, useSelectFrame } from "@/features/elearning/student-tier/components/use-student-tier";
import { asTier, formatLpDelta, unseenChanges } from "@/features/elearning/student-tier/tier-format";
import { getPersistedJsonValue, setPersistedJsonValue } from "@/stores/persisted-store";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { ergAlpha } from "@/themes/erg-color-schemes";

// Fixed confetti, as in the design: colour, left %, top %, rotation.
const CONFETTI = [
  [t.color.primary, 62, 14, 20], [t.color.warning, 38, 18, -30], [t.medal.gold, 74, 36, 45], [t.color.success, 80, 24, 0], [t.tier.vang.chip, 26, 40, -20], [t.tier.kc.chip, 58, 58, 30],
] as const;

const ghostCard = { bgcolor: t.color.surface, border: 1, borderColor: t.color.border, borderRadius: `${t.radius.card}px`, display: "block" } as const;

/** Design H16 backdrop: the app shell as blurred white blocks under a scrim, so the dialog reads the same on every page. */
function BackdropGhost() {
  return (
    <Box aria-hidden sx={{ inset: 0, position: "absolute" }}>
      <Box sx={{ display: "flex", filter: "blur(2px)", gap: 2, inset: 16, opacity: 0.6, position: "absolute" }}>
        <Box sx={{ bgcolor: t.color.surface, borderRadius: `${t.radius.shell}px`, width: 232 }} />
        <Box sx={{ display: "flex", flex: 1, flexDirection: "column", gap: 2 }}>
          <Box sx={{ ...ghostCard, height: 70 }} />
          <Box sx={{ ...ghostCard, height: 260 }} />
          <Box sx={{ ...ghostCard, flex: 1 }} />
        </Box>
      </Box>
      <Box sx={{ bgcolor: ergAlpha(t.color.text, 0.38), inset: 0, position: "absolute" }} />
    </Box>
  );
}

type Props = {
  move: RankMove;
  studentName: string;
  open: boolean;
  onClose: () => void;
  onUseFrame: () => void;
  onViewRank: () => void;
  /** The frame is being saved: "Dùng khung" spins and cannot be pressed twice. */
  framePending?: boolean;
};

// From Bạch kim on a tier is won in a promotion series (erg-spring RankEngine.SERIES_FROM); below it the step is immediate.
const SERIES_TIERS: readonly TierKey[] = ["lb", "kc", "ct"];

/**
 * A rank move (design H16): PROMOTED celebrates (and offers the new tier's frame when the tier changed),
 * DEMOTED is a calm note. A dialog on web, full screen on phones; shown once per move.
 */
export function RankMoveDialog({ move, studentName, open, onClose, onUseFrame, onViewRank, framePending = false }: Props) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down("sm"));
  const to = asTier(move.toKey);
  if (!to) return null;
  const from = asTier(move.fromKey);
  const toLabel = tierLabel(to, move.toDivision);
  const demoted = move.kind === "DEMOTED";
  // A frame unlocks on reaching a tier, so offer it for a promotion into a new tier.
  const newTier = !demoted && from !== to;
  const title = demoted ? `Bạn xuống ${toLabel}` : newTier ? `Lên bậc ${TIER_NAMES[to]}!` : `Lên ${toLabel}!`;
  const lead = demoted ? "Làm thêm bài để lấy lại: làm đúng, nộp đúng hạn được cộng XP; nộp trễ, nộp vội hay bỏ bài bị trừ." : newTier ? `${SERIES_TIERS.includes(to) ? "Bạn thắng chuỗi thăng hạng" : "Đủ XP, bạn"} lên bậc mới. Tiếp tục nộp bài đúng hạn nhé.` : `Đủ ${divisionXp(from ?? to) ?? 100} XP, bạn lên cấp mới. Tiếp tục nộp bài đúng hạn nhé.`;
  return (
    <Dialog
      aria-label={title}
      fullScreen={phone}
      fullWidth
      maxWidth={false}
      onClose={onClose}
      open={open}
      slotProps={{ backdrop: { children: <BackdropGhost />, sx: { bgcolor: t.color.surfaceMuted } }, paper: { sx: { backgroundImage: `linear-gradient(180deg, ${t.color.surfaceSubtle} 0, ${t.color.surface} 60%)`, borderRadius: phone ? 0 : `${t.radius.shell}px`, maxWidth: 520, overflow: "hidden", position: "relative" } } }}
    >
      {demoted ? null : (
        <>
          <Box aria-hidden data-design="H16.rays" sx={{ background: `repeating-conic-gradient(${alpha(t.medal.silver, 0.16)} 0 7deg, transparent 7deg 20deg)`, height: 760, left: "50%", mask: t.podium.raysMask, pointerEvents: "none", position: "absolute", top: 190, transform: "translate(-50%, -50%)", WebkitMask: t.podium.raysMask, width: 760 }} />
          {CONFETTI.map(([color, left, top, rotate]) => (
            <Box aria-hidden key={`${left}-${top}`} sx={{ background: color, borderRadius: "2px", height: 18, left: `${left}%`, position: "absolute", top: `${top}%`, transform: `rotate(${rotate}deg)`, width: 10 }} />
          ))}
        </>
      )}
      {!phone ? <ErgIconButton label="Đóng" onClick={onClose} sx={{ left: 12, position: "absolute", top: 12, zIndex: 1 }}><CloseRoundedIcon /></ErgIconButton> : null}
      <Box sx={{ display: "grid", gap: 2, justifyItems: "center", px: phone ? 3 : 5, pb: 3.5, pt: phone ? 16 : 3.5, position: "relative", textAlign: "center" }}>
        <ErgRankEmblem tier={to} size={demoted ? 96 : 128} />
        <Typography component="h2" variant="h1" data-design="H16.title" sx={{ ...t.type.display, letterSpacing: "-0.01em", lineHeight: 1.15 }}>{title}</Typography>
        <Typography sx={{ ...t.type.pageLead, color: "text.secondary", mb: 1 }}>{lead}</Typography>
        {from ? (
          <Box sx={{ ...cardSx, alignItems: "center", display: "flex", gap: 1.75, justifyContent: "center", px: 2, py: 1.75, width: "100%" }}>
            <Box sx={{ opacity: 0.8 }}><ErgRankEmblem tier={from} size={40} /><Typography variant="caption" sx={{ color: "text.secondary", display: "block" }}>{tierLabel(from, move.fromDivision)}</Typography></Box>
            <ArrowForwardRoundedIcon sx={{ color: "text.secondary" }} />
            <Box><ErgRankEmblem tier={to} size={48} /><Typography variant="caption" sx={{ display: "block", fontWeight: "fontWeightBold" }}>{toLabel}</Typography></Box>
          </Box>
        ) : null}
        {newTier ? (
          <Box sx={{ ...cardSx, alignItems: "center", display: "flex", gap: 1.75, px: 2, py: 1.75, textAlign: "left", width: "100%" }}>
            <TierAvatar name={studentName} tier={to} size={56} />
            <Box>
              <Typography variant="subtitle2">{`Khung viền ${TIER_NAMES[to]} đã mở`}</Typography>
              <Typography variant="caption" sx={{ color: "text.secondary" }}>Hiện quanh ảnh của bạn trên bảng xếp hạng và trong menu</Typography>
            </Box>
          </Box>
        ) : null}
        <Box sx={{ alignItems: "center", display: "flex", flexDirection: { xs: "column-reverse", sm: "row" }, gap: 1, justifyContent: "flex-end", mt: { sm: 1.5 }, width: "100%" }}>
          <ErgButton variant="text" onClick={onClose} sx={{ width: { xs: "100%", sm: "auto" } }}>{newTier ? "Để sau" : "Đóng"}</ErgButton>
          {newTier ? <ErgButton variant="outlined" onClick={onViewRank} sx={{ display: { xs: "none", sm: "inline-flex" }, whiteSpace: "nowrap" }}>Xem rank của tôi</ErgButton> : null}
          <ErgButton autoFocus variant="contained" loading={newTier && framePending} onClick={newTier ? onUseFrame : onViewRank} sx={{ minHeight: { xs: 52, sm: 0 }, whiteSpace: "nowrap", width: { xs: "100%", sm: "auto" } }}>{newTier ? `Dùng khung ${TIER_NAMES[to]}` : "Xem rank của tôi"}</ErgButton>
        </Box>
      </Box>
    </Dialog>
  );
}

const lastChangeKey = (accountId: string) => `erg-learning.rank-last-change.${accountId}`;

function toastChange(change: RankLpChange) {
  const tier = asTier(change.tierKey);
  const message = `${formatLpDelta(change.delta)} XP${tier ? ` · ${tierLabel(tier, change.division)}` : ""}`;
  const options = { description: change.assignmentTitle ?? undefined };
  if (change.delta < 0) toast.warning(message, options);
  else if (change.delta > 0) toast.success(message, options);
}

/**
 * Mount once in the student shell. Toasts XP changes not seen on this device yet (the first visit only records where
 * history stands) and shows the pending rank move once; any button or closing acknowledges it.
 */
export function RankMoveGate({ accountId, studentName, onViewRank }: { accountId: string; studentName: string; onViewRank: () => void }) {
  const mine = useMyRank(accountId);
  const queryClient = useQueryClient();
  const ack = useAcknowledgeRankMove(accountId);
  const frame = useSelectFrame(accountId);
  const [seen, setSeen] = useState<string | null>(null);
  const changes = mine.data?.recentChanges;

  useEffect(() => {
    if (!changes || !accountId) return;
    const key = lastChangeKey(accountId);
    const fresh = unseenChanges(changes, getPersistedJsonValue<string | null>(key, null));
    // Oldest first, at most 3, so a long absence does not bury the screen.
    fresh.slice(0, 3).reverse().forEach(toastChange);
    // "" (no history yet) is stored too, so the very first change of the season is still toasted.
    setPersistedJsonValue(key, changes[0]?.id ?? "");
    // A new ledger row means a hand-in landed: the player refetches rank + grade board; the frames and class boards follow here.
    if (fresh.length) {
      void queryClient.invalidateQueries({ queryKey: studentTierKeys.frames(accountId) });
      void queryClient.invalidateQueries({ queryKey: ["class-leaderboard", "student", accountId] });
    }
  }, [accountId, changes, queryClient]);

  const move = mine.data?.pendingMove;
  if (!move) return null;
  const done = () => { setSeen(move.id); ack.mutate(move.id); };
  return (
    <RankMoveDialog
      move={move}
      onClose={done}
      onUseFrame={() => frame.mutate(move.toKey, { onSettled: done })}
      onViewRank={() => { done(); onViewRank(); }}
      framePending={frame.isPending}
      open={seen !== move.id}
      studentName={studentName}
    />
  );
}
