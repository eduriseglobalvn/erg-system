import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Popover from "@mui/material/Popover";
import Typography from "@mui/material/Typography";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import type { PlayerRuntime } from "./use-player-runtime";

import { ErgRankEmblem } from "@/components/erg-mui/erg-tier";
import { formatDateVi, formatTimeVi } from "@/domain/formatters/format-date";
import { RANK_NAMES, divisionXp, formatViNumber, tierLabel, type TierKey } from "@/domain/student-tier/tiers";
import { loadAssignmentRankChanges, loadAssignmentXpPreview, loadMyRank, studentRankKeys, type MyRank } from "@/features/elearning/student-tier/api/student-tier-api";
import { studentPetKeys } from "@/features/elearning/student-pet/api/student-pet-api";
import { XpBreakdown } from "@/features/elearning/student-tier/components/rank-history";
import { TierProgress } from "@/features/elearning/student-tier/components/tier-parts";
import { asTier, emblemOf, formatLpDelta, lpProgress, nextRankStep, seriesNeedText } from "@/features/elearning/student-tier/tier-format";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import type { CrestKey } from "@/themes/erg-tier-crest-tokens";

/** Whose rank to show: a signed-in student taking an assigned quiz online; null hides the rank UI (teacher preview, portable, self-practice). */
export type QuizRankTarget = { accountId: string; assignmentId: string } | null;

/** A student in the student portal, or one who signed in on the shared login (their session lives in the lms portal). */
const isStudentScope = ({ learner, portal }: PlayerRuntime["attemptScope"]) => portal === "elearning" || Boolean(learner);

export function quizRankTarget(rt: Pick<PlayerRuntime, "activeSession" | "attemptScope">, portableOffline: boolean): QuizRankTarget {
  const { accountId } = rt.attemptScope;
  if (!rt.activeSession) return null;
  const { assignmentId, quizId } = rt.activeSession;
  // Self-practice runs with the quiz id as assignment id; portable packages use "portable:<id>".
  const assigned = assignmentId !== quizId && !assignmentId.startsWith("portable:");
  return !portableOffline && isStudentScope(rt.attemptScope) && accountId && assigned ? { accountId, assignmentId } : null;
}

/** Signed-in student on a self-practice run (quiz id as assignment id, or a "<quizId>#part<n>" part key). */
export function isSelfPracticeRun(rt: Pick<PlayerRuntime, "activeSession" | "attemptScope">, portableOffline: boolean): boolean {
  const { accountId } = rt.attemptScope;
  if (!rt.activeSession || portableOffline || !isStudentScope(rt.attemptScope) || !accountId) return false;
  const { assignmentId, quizId } = rt.activeSession;
  return assignmentId === quizId || assignmentId.startsWith(`${quizId}#part`);
}


const useRank = (target: QuizRankTarget) =>
  useQuery({ enabled: Boolean(target), queryKey: studentRankKeys.mine(target?.accountId ?? ""), queryFn: ({ signal }) => loadMyRank(signal), retry: false });

/** Frame tier of the signed-in student on this run (also self-practice); null for teacher preview, portable and while the rank loads. */
export function useQuizFrameTier(rt: Pick<PlayerRuntime, "attemptScope">, portableOffline: boolean): CrestKey | null {
  const { accountId } = rt.attemptScope;
  const mine = useQuery({ enabled: !portableOffline && isStudentScope(rt.attemptScope) && Boolean(accountId), queryKey: studentRankKeys.mine(accountId ?? ""), queryFn: ({ signal }) => loadMyRank(signal), retry: false });
  if (!mine.data) return null;
  return emblemOf(asTier(mine.data.tierKey) ?? "go", mine.data.challenger, mine.data.grandmaster);
}

function rankOf(rank: MyRank) {
  const tier: TierKey = asTier(rank.tierKey) ?? "go";
  const cap = divisionXp(tier);
  return { tier, cap, emblem: emblemOf(tier, rank.challenger, rank.grandmaster) ?? tier, name: rank.challenger ? RANK_NAMES.td : rank.grandmaster ? RANK_NAMES.dct : tierLabel(tier, rank.division) };
}

function Line({ label, value }: { label: string; value: number }) {
  return (
    <Box sx={{ display: "flex", gap: 2, justifyContent: "space-between" }}>
      <Typography variant="body2" sx={{ color: "text.secondary" }}>{label}</Typography>
      <Typography variant="body2" sx={{ color: t.color.success, fontVariantNumeric: "tabular-nums", fontWeight: "fontWeightBold", whiteSpace: "nowrap" }}>{formatLpDelta(value)}</Typography>
    </Box>
  );
}

/** RankV2Quiz: the student's tier and XP in the player header; opens how much XP this assignment can give. */
export function QuizRankChip({ target, questionCount }: { target: QuizRankTarget; questionCount: number }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const mine = useRank(target);
  const preview = useQuery({
    enabled: Boolean(target),
    queryKey: studentRankKeys.xpPreview(target?.accountId ?? "", target?.assignmentId ?? ""),
    queryFn: ({ signal }) => loadAssignmentXpPreview(target?.assignmentId ?? "", signal),
    retry: false,
  });
  if (!target || !mine.data || !preview.data) return null;
  const { tier, cap, emblem, name } = rankOf(mine.data);
  const next = nextRankStep(tier, mine.data.division);
  const xp = preview.data;
  const minutes = xp.timeLimitMinutes ?? Math.ceil((questionCount * xp.secondsPerQuestion) / 60);
  return (
    <>
      <ButtonBase
        aria-haspopup="dialog"
        aria-label={`Bậc ${name}, ${mine.data.lp} XP. Xem XP bài này`}
        data-design="RankV2Quiz.chip"
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{ alignItems: "center", border: 1, borderColor: t.color.border, borderRadius: `${t.radius.chip}px`, display: "inline-flex", gap: 0.75, mr: 1, px: 1, py: 0.25, typography: "caption", whiteSpace: "nowrap" }}
      >
        <ErgRankEmblem tier={emblem} size={18} />
        <Box component="span" sx={{ color: t.tierTitle[tier], fontWeight: "fontWeightBold" }}>{name}</Box>
        <Box component="span" sx={{ color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>{cap === null ? `${formatViNumber(mine.data.lp)} XP` : `${mine.data.lp} / ${cap} XP`}</Box>
      </ButtonBase>
      <Popover
        anchorEl={anchor}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        onClose={() => setAnchor(null)}
        open={Boolean(anchor)}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        slotProps={{ paper: { sx: { display: "grid", gap: 1.5, maxWidth: 340, p: 2 } } }}
      >
        <Box sx={{ display: "grid", gap: 0.75 }}>
          <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
            <ErgRankEmblem tier={emblem} size={28} />
            <Typography variant="subtitle2" sx={{ color: t.tierTitle[tier] }}>{name}</Typography>
          </Box>
          {cap === null ? null : <TierProgress tier={tier} value={lpProgress(mine.data.lp, tier)} height={6} />}
          {cap !== null && next ? (
            <Typography variant="caption" sx={{ color: "text.secondary" }}>
              {`Còn ${Math.max(0, cap - mine.data.lp)} XP nữa lên ${next.tier === "ct" ? "Cao thủ" : tierLabel(next.tier, next.division)}`}
            </Typography>
          ) : null}
        </Box>
        {xp.counts ? (
          <Box sx={{ borderTop: 1, borderTopColor: t.color.divider, display: "grid", gap: 0.75, pt: 1.5 }}>
            <Typography variant="subtitle2">Bài này cho tối đa</Typography>
            <Line label={`Làm đúng hết ${questionCount} câu (gồm thưởng đạt từ 90%)`} value={(xp.accuracyXp)} />
            {xp.speedXp > 0 ? <Line label={`Làm nhanh: đúng từ ${Math.ceil((questionCount * xp.speedMinAccuracyPct) / 100)} câu, xong trước ${minutes} phút`} value={(xp.speedXp)} /> : null}
            {xp.deadlineXp > 0 ? <Line label={xp.dueAt ? `Nộp đúng hạn: trước ${formatTimeVi(xp.dueAt)} ngày ${formatDateVi(xp.dueAt)}` : "Nộp đúng hạn"} value={(xp.deadlineXp)} /> : null}
            <Box sx={{ borderTop: 1, borderTopColor: t.color.divider, display: "flex", justifyContent: "space-between", pt: 0.75 }}>
              <Typography variant="subtitle2">Nhiều nhất</Typography>
              <Typography variant="subtitle2" sx={{ color: t.color.success, fontVariantNumeric: "tabular-nums" }}>{`${formatLpDelta(xp.maxXp)} XP`}</Typography>
            </Box>
          </Box>
        ) : (
          <Typography variant="body2" sx={{ color: "text.secondary" }}>Bạn đã làm đúng hết bài này: làm lại không cộng thêm XP.</Typography>
        )}
        <Typography variant="caption" sx={{ color: "text.secondary" }}>{REDO_RULE} Thẻ này không cho biết câu nào đúng hay sai.</Typography>
      </Popover>
    </>
  );
}

const REDO_RULE = "Làm lại chỉ được cộng phần cao hơn lần tốt nhất; lần đầu đạt từ 90% được thưởng thêm.";
/** The backend writes the XP just after the hand-in is saved: look again 2, 4, 8 and 16 s apart, then stop. */
const XP_LOOKS_MS = [2_000, 6_000, 14_000, 30_000];

/** Time to the next look; false once the last one passed. A look due within half a second is the one just made. */
export function nextXpLook(openedAt: number, now = Date.now()): number | false {
  const due = XP_LOOKS_MS.find((at) => openedAt + at - now > 500);
  return due === undefined ? false : openedAt + due - now;
}

/**
 * The rank, PET and board change only once the ledger has the hand-in's row, so they are read again then and not at the hand-in too.
 * A pupil who leaves before that finds them marked old, and the next screen reads them.
 */
function useReloadWhenXpLands(accountId: string | undefined, landed: boolean) {
  const queryClient = useQueryClient();
  const reloaded = useRef(false);
  useEffect(() => {
    if (!landed || !accountId) return;
    reloaded.current = true;
    void queryClient.invalidateQueries({ queryKey: studentRankKeys.root, refetchType: "none" });
    for (const queryKey of [studentRankKeys.mine(accountId), studentRankKeys.board(accountId), studentRankKeys.master(accountId), studentPetKeys.root, ["class-leaderboard", "student", accountId]]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  }, [accountId, landed, queryClient]);
  useEffect(() => () => {
    if (reloaded.current || !accountId) return;
    for (const queryKey of [studentRankKeys.root, studentPetKeys.root]) void queryClient.invalidateQueries({ queryKey });
  }, [accountId, queryClient]);
}

/** The XP a self-practice hand-in earned: its ledger row carries the attempt id as assignment id. A run that beats no earlier one earns nothing. */
export function QuizSelfPracticeXpNote({ accountId, attemptId }: { accountId: string; attemptId: string }) {
  const [openedAt] = useState(() => Date.now());
  const changes = useQuery({
    enabled: Boolean(accountId),
    queryKey: studentRankKeys.assignmentChanges(accountId, attemptId),
    queryFn: ({ signal }) => loadAssignmentRankChanges(attemptId, signal),
    refetchInterval: ({ state }) => (state.data?.length ? false : nextXpLook(openedAt)),
    retry: false,
  });
  const earned = changes.data?.[0];
  useReloadWhenXpLands(accountId, Boolean(earned));
  return earned ? (
    <Typography data-design="RankV2Result.selfPractice" variant="subtitle2" sx={{ color: earned.delta > 0 ? t.color.success : "text.secondary", textAlign: "center" }}>
      {earned.delta > 0 ? `Lượt tự ôn này được ${formatLpDelta(earned.delta)} XP` : "Lượt tự ôn này không được cộng XP"}
    </Typography>
  ) : (
    <Typography data-design="RankV2Result.selfPractice" variant="caption" sx={{ color: "text.secondary" }}>XP tự ôn được cộng trong ít phút. Làm lại chỉ được cộng phần cao hơn lần tốt nhất trong tuần.</Typography>
  );
}

/**
 * RankV2Result: the XP this hand-in earned and where it leaves the student's tier. The ledger holds every hand-in of the
 * assignment; only the rows since `startedAt` (server start of this attempt) are this one's.
 */
export function QuizRankResult({ target, startedAt }: { target: QuizRankTarget; startedAt: string }) {
  const [openedAt] = useState(() => Date.now());
  const thisHandIn = (change: { at: string }) => Date.parse(change.at) >= Date.parse(startedAt);
  const mine = useRank(target);
  const changes = useQuery({
    enabled: Boolean(target),
    queryKey: studentRankKeys.assignmentChanges(target?.accountId ?? "", target?.assignmentId ?? ""),
    queryFn: ({ signal }) => loadAssignmentRankChanges(target?.assignmentId ?? "", signal),
    refetchInterval: ({ state }) => (state.data?.some(thisHandIn) ? false : nextXpLook(openedAt)),
    retry: false,
  });
  const accountId = target?.accountId;
  const landed = changes.data?.some(thisHandIn) ?? false;
  useReloadWhenXpLands(accountId, landed);
  if (!target || !mine.data || !changes.data) return null;
  const { tier, cap, emblem, name } = rankOf(mine.data);
  const earned = changes.data.filter(thisHandIn);
  const total = earned.reduce((sum, change) => sum + change.delta, 0);
  return (
    <Box data-design="RankV2Result" sx={{ border: 1, borderColor: t.color.border, borderRadius: `${t.radius.card}px`, display: "grid", gap: 1.25, p: 2 }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.5 }}>
        <ErgRankEmblem tier={emblem} size={36} />
        <Box sx={{ display: "grid", flex: 1, gap: 0.5, minWidth: 0 }}>
          <Box sx={{ alignItems: "baseline", display: "flex", gap: 1, justifyContent: "space-between" }}>
            <Typography variant="subtitle2" sx={{ color: t.tierTitle[tier] }}>{name}</Typography>
            <Typography variant="caption" sx={{ color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>{cap === null ? `${formatViNumber(mine.data.lp)} XP` : `${mine.data.lp} / ${cap} XP`}</Typography>
          </Box>
          {cap === null ? null : <TierProgress tier={tier} value={lpProgress(mine.data.lp, tier)} height={6} />}
        </Box>
        {earned.length ? (
          <Typography variant="h6" sx={{ color: total < 0 ? t.color.danger : t.color.success, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{`${formatLpDelta(total)} XP`}</Typography>
        ) : null}
      </Box>
      {earned.length ? (
        earned.map((change) => <XpBreakdown key={change.id} change={change} />)
      ) : (
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {changes.data.length ? `${REDO_RULE} Nếu lần này được cộng, XP sẽ hiện ở đây sau ít giây.` : "XP của bài này đang được tính, sẽ hiện ở đây sau ít phút."}
        </Typography>
      )}
      {earned.length && mine.data.inSeries ? (
        <Typography variant="caption" sx={{ color: "text.secondary" }}>{`Bạn đang trong chuỗi thăng hạng, XP giữ ở mức đầy cho đến khi xong chuỗi. ${seriesNeedText(mine.data)}`}</Typography>
      ) : null}
    </Box>
  );
}
