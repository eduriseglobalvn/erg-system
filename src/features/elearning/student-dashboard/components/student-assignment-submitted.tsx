import type { ReactNode } from "react";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { formatViNumber } from "@/domain/student-tier/tiers";
import { ProgressBar, SubjectIcon, boardCardSx, rowButtonSx, tableHeadSx } from "@/features/elearning/student-dashboard/components/student-assignment-parts";
import { KindSection } from "@/features/elearning/student-dashboard/components/student-assignment-section";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import {
  beforeDueLabel, countedScore10, countedTen, ofKind, percentBand, rawScoreLabel, resultsHeldLabel, score10, scoreBand, scorePercent, shortDateTime, submittedStats, type ScoreBand,
} from "@/features/elearning/student-dashboard/utils/assignment-board";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

// Canvas table column positions (H09): title 335, time 147, correct 240, score 100 (+16 inner padding), tries 77, action 128.
const WEB_COLUMNS = "minmax(0,335px) minmax(0,147px) minmax(0,240px) 150px 77px 128px";
const BAND_COLOR: Record<ScoreBand, string> = { error: t.color.danger, ok: t.color.success, primary: t.color.primary };
const BAND_TILE: Record<ScoreBand, { bg: string; fg: string }> = {
  error: { bg: t.statusTint.error.bg, fg: t.statusTint.error.color },
  ok: { bg: t.statusTint.success.bg, fg: t.statusTint.success.color },
  primary: { bg: t.statusTint.info.bg, fg: t.statusTint.info.color },
};
const BAR_COLOR = { ok: t.color.success, primary: t.color.primary, warning: t.color.warning } as const;

const attemptsLabel = (a: StudentDashboardAssignment) => `${a.attemptCount && a.attemptCount > 0 ? a.attemptCount : 1} lần`;
// Owner rule 02/12/2026: practice is redone freely and counts the best; a test is one attempt and only reviewed.
const practice = (a: StudentDashboardAssignment) => a.kind !== "TEST";
const actionText = (a: StudentDashboardAssignment) =>
  a.status === "in_progress" ? "Làm tiếp" : a.retakeGranted || (practice(a) && !a.closed) ? "Làm lại" : "Xem lại bài làm";
function actionNote(a: StudentDashboardAssignment) {
  if (a.status === "in_progress") return "Bạn đang làm lại dở bài này";
  if (a.retakeGranted) return "Giáo viên cho bạn làm lại 1 lần";
  if (!practice(a)) return "Bài kiểm tra không làm lại được";
  return a.closed ? "Bài đã hết hạn nên chỉ xem lại được" : "Làm lại bao nhiêu lần cũng được";
}
const countedBand = (a: StudentDashboardAssignment) => {
  const ten = countedTen(a);
  return ten === null ? null : scoreBand(ten, 10);
};
/** Practice with more than one hand-in: "Cao nhất 8,5 · Gần nhất 7". */
const practiceScores = (a: StudentDashboardAssignment) =>
  practice(a) && (a.attemptCount ?? 1) > 1 && a.bestScorePercent != null && score10(a) ? `Cao nhất ${countedScore10(a)} · Gần nhất ${score10(a)}` : "";
const attemptsText = (a: StudentDashboardAssignment) => (practice(a) ? `Đã làm ${attemptsLabel(a)}` : "Đã nộp");
const meta = (a: StudentDashboardAssignment) => [a.subjectLabel, a.totalQuestions ? `${a.totalQuestions} câu` : ""].filter(Boolean).join(" · ");
const correctText = (a: StudentDashboardAssignment) => (a.correctCount != null && a.totalQuestions ? `${a.correctCount}/${a.totalQuestions}` : "");

export function Ring({ value, size, label }: { value: number; size: number; label: string }) {
  const pct = Math.max(0, Math.min(100, value * 10));
  return (
    <Box aria-hidden sx={{ alignItems: "center", background: `conic-gradient(${t.color.primary} ${pct}%, ${t.color.divider} 0)`, borderRadius: "50%", display: "grid", flexShrink: 0, height: size, placeItems: "center", width: size }}>
      <Box sx={{ alignItems: "center", bgcolor: "background.paper", borderRadius: "50%", display: "flex", height: size - 12, justifyContent: "center", width: size - 12 }}>
        <Typography component="span" variant={size > 64 ? "h5" : "subtitle2"}>{label}</Typography>
      </Box>
    </Box>
  );
}

function Kpi({ title, children, note }: { title: string; children: ReactNode; note?: ReactNode }) {
  return (
    <Box sx={{ ...boardCardSx, display: "grid", gap: 0.5, p: 2 }}>
      <Typography color="textSecondary" variant="caption">{title}</Typography>
      <Box sx={{ alignItems: "baseline", display: "flex", gap: 0.25 }}>{children}</Box>
      {note}
    </Box>
  );
}

const Big = ({ children, color }: { children: ReactNode; color?: string }) => <Typography component="span" sx={{ ...t.type.stat, color, fontVariantNumeric: "tabular-nums" }}>{children}</Typography>;
const Unit = ({ children }: { children: ReactNode }) => <Typography color="textSecondary" component="span" sx={t.type.pageLead}>{children}</Typography>;

/** The server's average, over every assignment and not only the loaded page. */
export type BoardAverage = { averageTen: string; count: number } | null | undefined;

function WebKpis({ items }: { items: StudentDashboardAssignment[] }) {
  const s = submittedStats(items);
  if (!s.count) return null;
  const correctPct = s.correct ? Math.round((s.correct.right / s.correct.total) * 100) : 0;
  const best = s.best;
  const bestCorrect = best && correctText(best) ? ` · đúng ${correctText(best)} câu` : "";
  return (
    <Box data-design="submitted-kpis" sx={{ alignItems: "stretch", display: "grid", gap: 2, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(auto-fit, minmax(220px, 1fr))" } }}>
      <Box sx={{ ...boardCardSx, alignItems: "center", display: "flex", gap: 1.5, p: 2 }}>
        <Ring label={s.averageTen} size={52} value={Number(s.averageTen.replace(",", "."))} />
        <Box sx={{ display: "grid", gap: 0.5, minWidth: 0 }}>
          <Typography color="textSecondary" variant="caption">Điểm trung bình</Typography>
          <Box sx={{ alignItems: "baseline", display: "flex", gap: 0.25 }}><Big>{s.averageTen}</Big><Unit>/10</Unit></Box>
          <Typography color="textSecondary" variant="caption">{`${s.count} bài · luyện tập lấy điểm cao nhất`}</Typography>
        </Box>
      </Box>
      {s.correct ? (
        <Kpi note={<Typography color="textSecondary" variant="caption">{`${correctPct}% số câu của ${s.count} bài`}</Typography>} title="Câu trả lời đúng">
          <Big>{s.correct.right}</Big><Unit>{`/${s.correct.total} câu`}</Unit>
        </Kpi>
      ) : null}
      {best ? (
        <Kpi note={<Typography color="textSecondary" noWrap variant="caption">{`${best.title}${bestCorrect}`}</Typography>} title="Bài cao nhất">
          <Big color={BAND_COLOR[countedBand(best)!]}>{countedScore10(best)}</Big><Unit>/10</Unit>
        </Kpi>
      ) : null}
      {s.onTime ? (
        <Kpi note={<Typography color="textSecondary" variant="caption">Nộp trước hạn lần đầu được thưởng thêm XP</Typography>} title="Nộp đúng hạn">
          <Big>{s.onTime.done}</Big><Unit>{`/${s.onTime.total} bài`}</Unit>
        </Kpi>
      ) : null}
    </Box>
  );
}

function WebRow({ a, onOpen }: { a: StudentDashboardAssignment; onOpen: (id: string) => void }) {
  const percent = scorePercent(a);
  const band = countedBand(a);
  const before = beforeDueLabel(a);
  return (
    <Box data-design="submitted-row" sx={{ alignItems: "center", borderTop: 1, borderColor: "divider", columnGap: 2, display: "grid", gridTemplateColumns: WEB_COLUMNS, px: 2, py: 1.5 }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, minWidth: 0 }}>
        <SubjectIcon assignment={a} />
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap variant="subtitle2">{a.title}</Typography>
          <Typography color="textSecondary" noWrap variant="caption">{meta(a)}</Typography>
        </Box>
      </Box>
      <Box>
        <Typography sx={t.type.small}>{shortDateTime(a.submittedAt)}</Typography>
        {before ? <Typography sx={{ color: before.late ? "error.main" : "success.main" }} variant="caption">{before.text}</Typography> : null}
      </Box>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
        <Typography variant="subtitle2" sx={{ minWidth: 56 }}>{correctText(a)}</Typography>
        {percent !== null ? (
          <>
            <ProgressBar color={BAR_COLOR[percentBand(percent)]} label="Tỉ lệ đúng" percent={percent} />
            <Typography color="textSecondary" sx={{ minWidth: 36, textAlign: "right" }} variant="caption">{`${percent}%`}</Typography>
          </>
        ) : null}
      </Box>
      <Box sx={{ pr: 2, textAlign: "right" }}>
        {band ? (
          <>
            <Box sx={{ alignItems: "baseline", display: "flex", gap: 0.25, justifyContent: "flex-end" }}>
              <Typography component="span" sx={{ color: BAND_COLOR[band], fontVariantNumeric: "tabular-nums", lineHeight: 1 }} variant="h2">{countedScore10(a)}</Typography>
              <Unit>/10</Unit>
            </Box>
            {/* Block, not the inline caption span: the line wraps inside the 150px column instead of running into "Lần làm". */}
            <Typography color="textSecondary" component="p" variant="caption">{practiceScores(a) || rawScoreLabel(a)}</Typography>
          </>
        ) : <Typography color="textSecondary" component="p" variant="caption">{resultsHeldLabel(a)}</Typography>}
      </Box>
      <Box sx={{ display: "grid", gap: 0.5, justifyItems: "start" }}>
        <Typography sx={t.type.small}>{attemptsText(a)}</Typography>
      </Box>
      <Box sx={{ textAlign: "right" }}>
        <Button disabled={!a.quizId} onClick={() => onOpen(a.id)} size="small" sx={rowButtonSx} title={actionNote(a)} variant="outlined">{actionText(a)}</Button>
      </Box>
    </Box>
  );
}

function MobileRow({ a, onOpen }: { a: StudentDashboardAssignment; onOpen: (id: string) => void }) {
  const band = countedBand(a);
  const correct = correctText(a);
  const done = [shortDateTime(a.submittedAt) ? `Nộp ${shortDateTime(a.submittedAt)}` : "", correct ? `đúng ${correct} câu` : "", practiceScores(a) || (correct ? "" : rawScoreLabel(a)) || resultsHeldLabel(a)].filter(Boolean).join(" · ");
  return (
    <ButtonBase data-design="submitted-card" disabled={!a.quizId} onClick={() => onOpen(a.id)} sx={{ alignItems: "center", display: "flex", gap: 1.5, justifyContent: "stretch", px: 2, py: 1.5, textAlign: "left", width: "100%", "& + &": { borderColor: "divider", borderTopStyle: "solid", borderTopWidth: 1 } }}>
      <SubjectIcon assignment={a} size={36} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="p" sx={{ overflowWrap: "anywhere" }} variant="subtitle2">{a.title}</Typography>
        <Typography color="textSecondary" component="p" variant="caption">{`${meta(a)} · ${attemptsText(a)}`}</Typography>
        {done ? <Typography color="textSecondary" component="p" variant="caption">{done}</Typography> : null}
        <Typography color="primary" component="p" sx={{ alignItems: "center", display: "inline-flex", mt: 0.25 }} title={actionNote(a)} variant="subtitle2">{actionText(a)}<ChevronRightRoundedIcon sx={{ fontSize: t.size.iconMd }} /></Typography>
      </Box>
      {band ? (
        <Box sx={{ alignItems: "center", bgcolor: BAND_TILE[band].bg, borderRadius: `${t.radius.control}px`, color: BAND_TILE[band].fg, display: "flex", flexShrink: 0, fontVariantNumeric: "tabular-nums", height: 48, justifyContent: "center", minWidth: 56, px: 1, typography: "h6" }}>{countedScore10(a)}</Box>
      ) : null}
    </ButtonBase>
  );
}

/** Average and best figures over both kinds. */
export function SubmittedSummary({ items, mobile }: { items: StudentDashboardAssignment[]; mobile: boolean }) {
  const s = submittedStats(items);
  if (!mobile) return <WebKpis items={items} />;
  if (!s.count) return null;
  return (
    <Box data-design="submitted-summary" sx={{ ...boardCardSx, alignItems: "center", display: "flex", gap: 2, p: 2 }}>
      <Ring label={s.averageTen} size={72} value={Number(s.averageTen.replace(",", "."))} />
      <Box>
        <Typography variant="subtitle2">{`Điểm trung bình · ${s.count} bài`}</Typography>
        <Typography color="textSecondary" component="p" variant="caption">Luyện tập lấy điểm cao nhất, kiểm tra lấy lần làm duy nhất</Typography>
        {s.correct ? <Box component="span" sx={{ bgcolor: t.statusTint.success.bg, borderRadius: `${t.radius.chip}px`, color: t.statusTint.success.color, display: "inline-block", mt: 0.5, px: 1.25, py: 0.25, typography: "caption" }}>{`Đúng ${formatViNumber(s.correct.right)}/${formatViNumber(s.correct.total)} câu`}</Box> : null}
      </Box>
    </Box>
  );
}

/** Handed-in work of one kind (H09 web / H02b mobile). */
export function SubmittedList({ items, mobile, onOpen }: { items: StudentDashboardAssignment[]; mobile: boolean; onOpen: (id: string) => void }) {
  if (mobile) return <Box sx={boardCardSx}>{items.map((a) => <MobileRow a={a} key={a.id} onOpen={onOpen} />)}</Box>;
  return (
    <Box sx={boardCardSx}>
      <Box sx={{ ...tableHeadSx, gridTemplateColumns: WEB_COLUMNS, px: 2, py: 1.5 }}>
        {["Bài", "Nộp lúc", "Câu đúng", "Điểm", "Lần làm", ""].map((label, index) => <Typography color="textSecondary" key={index} sx={{ pr: index === 3 ? 2 : 0, textAlign: index === 3 ? "right" : "left" }} variant="caption">{label}</Typography>)}
      </Box>
      {items.map((a) => <WebRow a={a} key={a.id} onOpen={onOpen} />)}
    </Box>
  );
}

/** Kiểm tra, then Luyện tập, under their own headings. */
export function SubmittedBoard({ items, mobile, onOpen }: { items: StudentDashboardAssignment[]; mobile: boolean; onOpen: (id: string) => void }) {
  return (["TEST", "PRACTICE"] as const).map((kind) => {
    const own = ofKind(items, kind);
    return own.length ? <KindSection count={own.length} key={kind} kind={kind} mobile={mobile}><SubmittedList items={own} mobile={mobile} onOpen={onOpen} /></KindSection> : null;
  });
}
