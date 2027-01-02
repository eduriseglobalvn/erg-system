import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import QuizRoundedIcon from "@mui/icons-material/QuizRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import { formatTimeVi } from "@/domain/formatters/format-date";
import { formatViNumber } from "@/domain/student-tier/tiers";
import { KindPill, Pill, ProgressBar, SubjectIcon, boardCardSx, rowButtonSx, type PillTone } from "@/features/elearning/student-dashboard/components/student-assignment-parts";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import {
  countedScore10, dueChip, dueClock, dueShort, groupSummary, groupTodo, opensLabel, pickResume, progressPercent, type AssignmentKind, type BoardGroup,
} from "@/features/elearning/student-dashboard/utils/assignment-board";
import { ergAlpha } from "@/themes/erg-color-schemes";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { useServerNow } from "@/lib/server-clock";

// The title takes the free width; due chip, XP and action keep fixed columns so they line up down the list.
const WEB_COLUMNS = "minmax(0,1fr) 124px 92px 132px";
// The overview column is narrower: the XP moves into the text line.
const COMPACT_COLUMNS = "minmax(0,1fr) 124px 132px";
const CHIP_TONE: Record<"warn" | "muted" | "error", PillTone> = { error: "error", muted: "muted", warn: "warn" };
const actionLabel = (a: StudentDashboardAssignment) => (a.status === "in_progress" ? "Làm tiếp" : a.status === "submitted" || a.retakeGranted ? "Làm lại" : a.kind === "TEST" ? "Bắt đầu làm bài" : "Bắt đầu");
const started = (a: StudentDashboardAssignment) => a.status === "in_progress" && (a.answeredCount ?? 0) > 0 && Boolean(a.totalQuestions);

function metaLine(a: StudentDashboardAssignment, mobile: boolean, once = true): string {
  const test = a.kind === "TEST";
  const minutes = a.estimatedMinutes ? (test ? `${a.estimatedMinutes} phút` : `khoảng ${a.estimatedMinutes} phút`) : "";
  return [a.subjectLabel, a.totalQuestions ? `${a.totalQuestions} câu` : "", mobile ? "" : minutes, test ? (a.retakeGranted ? "Giáo viên cho làm lại" : once ? "Chỉ được làm 1 lần" : "") : ""].filter(Boolean).join(" · ");
}

/** Second line of a web row: what it is, where the student stands, when it is due. */
function rowMeta(a: StudentDashboardAssignment, now: number, compact: boolean): string {
  const best = countedScore10(a);
  const state = a.status === "submitted" ? `đã nộp${best ? `, cao nhất ${best}/10` : ""}` : started(a) ? `đang làm ${a.answeredCount}/${a.totalQuestions}` : "";
  const clock = a.status === "submitted" ? "" : dueClock(a, now);
  return [metaLine(a, false, compact), state, clock ? `hạn ${clock}` : "", compact && a.xpReward ? `+${formatViNumber(a.xpReward)} XP` : ""].filter(Boolean).join(" · ");
}

function RowAction({ a, contained, short = false, onOpen }: { a: StudentDashboardAssignment; contained: boolean; /** Phone: no room for "Bắt đầu làm bài". */ short?: boolean; onOpen: (id: string) => void }) {
  const opens = opensLabel(a, useServerNow());
  return (
    <Button disabled={!a.quizId || Boolean(opens)} onClick={() => onOpen(a.id)} size="small" sx={rowButtonSx} variant={contained ? "contained" : "outlined"}>
      {opens || (short ? actionLabel(a).replace(" làm bài", "") : actionLabel(a))}
    </Button>
  );
}

/** Questions done out of all of them, around the card's own colour. */
function DoneRing({ a, quiet, size }: { a: StudentDashboardAssignment; quiet: boolean; size: number }) {
  const line = size * 0.09;
  const radius = (size - line) / 2;
  const around = 2 * Math.PI * radius;
  const circle = { cx: size / 2, cy: size / 2, fill: "none", r: radius, strokeWidth: line };
  return (
    <Box aria-label="Tiến độ" aria-valuemax={100} aria-valuemin={0} aria-valuenow={progressPercent(a)} role="progressbar" sx={{ display: "grid", flexShrink: 0, height: size, placeItems: "center", position: "relative", width: size }}>
      <Box aria-hidden component="svg" sx={{ inset: 0, position: "absolute", transform: "rotate(-90deg)" }} viewBox={`0 0 ${size} ${size}`}>
        <circle {...circle} style={{ stroke: quiet ? t.color.divider : ergAlpha(t.color.onPrimary, 0.25) }} />
        <circle {...circle} strokeDasharray={`${(around * progressPercent(a)) / 100} ${around}`} strokeLinecap="round" style={{ stroke: quiet ? t.color.primary : t.color.onPrimary }} />
      </Box>
      <Box sx={{ textAlign: "center" }}>
        <Typography component="p" sx={{ fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }} variant="subtitle1">{`${a.answeredCount}/${a.totalQuestions}`}</Typography>
        <Typography component="p" sx={{ ...t.type.micro, lineHeight: 1.2 }}>câu</Typography>
      </Box>
    </Box>
  );
}

/**
 * The highlighted assignment: the test to do, else "Đang làm dở", else "Làm tiếp theo" on the overview.
 * It owns the single contained button of the screen, recoloured white on the primary card.
 * `quiet`: started practice while a test holds that place, so a light card with an outlined button.
 */
export function FocusCard({ a, now, mobile, quiet = false, onOpen }: { a: StudentDashboardAssignment; now: number; mobile: boolean; quiet?: boolean; onOpen: (id: string) => void }) {
  const doing = started(a);
  const opens = opensLabel(a, now);
  const total = a.totalQuestions ?? 0;
  const left = doing && a.estimatedMinutes ? Math.max(1, Math.round((a.estimatedMinutes * (total - (a.answeredCount ?? 0))) / total)) : null;
  const clock = dueClock(a, now);
  const sub = (doing
    ? [left ? `Còn khoảng ${left} phút` : "", clock ? `hạn ${clock}` : "", mobile ? "" : a.teacherName]
    : [total ? `${total} câu` : "", a.estimatedMinutes ? (a.kind === "TEST" ? `${a.estimatedMinutes} phút` : `khoảng ${a.estimatedMinutes} phút`) : "", clock ? `hạn ${clock}` : "", a.kind === "TEST" ? (a.retakeGranted ? "giáo viên cho làm lại" : "chỉ làm 1 lần") : ""]
  ).filter(Boolean).join(" · ");
  const eyebrow = [a.kind === "TEST" ? "Bài kiểm tra" : "", doing ? "Đang làm dở" : a.kind === "TEST" ? "" : "Làm tiếp theo", a.subjectLabel].filter(Boolean).join(" · ");
  const xp = a.xpReward ? (mobile || !a.dueAt ? `+${formatViNumber(a.xpReward)} XP` : `+${formatViNumber(a.xpReward)} XP nếu nộp trước ${formatTimeVi(a.dueAt)}`) : "";
  const ringSize = mobile ? 76 : 96;
  return (
    <Box data-design="resume-card" sx={{ alignItems: "center", bgcolor: quiet ? "background.paper" : "primary.main", border: 1, borderColor: quiet ? "divider" : "primary.main", borderRadius: `${quiet ? t.radius.card : t.radius.shell}px`, color: quiet ? "text.primary" : "primary.contrastText", columnGap: mobile ? 1.75 : 3, display: "flex", flexWrap: mobile ? "wrap" : "nowrap", p: mobile ? 2 : quiet ? 2.5 : 3, rowGap: 1.75 }}>
      {doing ? <DoneRing a={a} quiet={quiet} size={ringSize} /> : (
        <Box aria-hidden sx={{ alignItems: "center", bgcolor: quiet ? t.color.primarySofter : ergAlpha(t.color.onPrimary, 0.18), borderRadius: `${t.radius.card}px`, display: "flex", flexShrink: 0, height: mobile ? 48 : 64, justifyContent: "center", width: mobile ? 48 : 64 }}>
          {a.kind === "TEST" ? <QuizRoundedIcon fontSize="large" /> : <PlayArrowRoundedIcon fontSize="large" />}
        </Box>
      )}
      <Box sx={{ flex: "1 1 180px", minWidth: 0 }}>
        <Typography component="p" sx={{ opacity: quiet ? undefined : 0.95, ...t.type.label }}>{eyebrow}</Typography>
        <Typography component="h3" sx={{ my: 0.5, overflowWrap: "anywhere" }} variant={mobile ? "h6" : "h4"}>{a.title}</Typography>
        <Typography sx={{ color: quiet ? "text.secondary" : undefined, ...t.type.small }}>{sub}</Typography>
      </Box>
      <Box sx={{ alignItems: "center", display: "flex", flex: mobile ? "1 1 100%" : "none", flexDirection: mobile ? "row" : "column", gap: mobile ? 1.5 : 1 }}>
        <Button
          disabled={!a.quizId || Boolean(opens)}
          onClick={() => onOpen(a.id)}
          startIcon={<PlayArrowRoundedIcon />}
          sx={quiet ? { flex: mobile ? 1 : undefined, minHeight: 44, whiteSpace: "nowrap" } : { bgcolor: "background.paper", color: "primary.main", flex: mobile ? 1 : undefined, minHeight: mobile ? 44 : 48, px: mobile ? 2 : 3.5, whiteSpace: "nowrap", "&:hover": { bgcolor: t.color.primarySofter } }}
          variant={quiet ? "outlined" : "contained"}
        >
          {opens || actionLabel(a)}
        </Button>
        {xp ? <Typography component="span" sx={{ color: quiet ? t.statusTint.info.color : undefined, whiteSpace: "nowrap", ...t.type.label }}>{xp}</Typography> : null}
      </Box>
    </Box>
  );
}

/** One assignment on one line (Bài tập and the overview share it): what and when on the left, then deadline, reward and action. */
export function TodoRow({ a, now, contained, compact = false, onOpen }: { a: StudentDashboardAssignment; now: number; contained: boolean; compact?: boolean; onOpen: (id: string) => void }) {
  const chip = dueChip(a, now);
  return (
    <Box data-design="todo-row" sx={{ alignItems: "center", columnGap: 2, display: "grid", gridTemplateColumns: compact ? COMPACT_COLUMNS : WEB_COLUMNS, px: 2.5, py: 1.5, "& + &": { borderTop: 1, borderColor: "divider" } }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, minWidth: 0 }}>
        <SubjectIcon assignment={a} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap variant="subtitle2">{a.title}</Typography>
          <Box sx={{ alignItems: "center", display: "flex", gap: 0.75, minWidth: 0, mt: 0.25 }}>
            {compact ? <KindPill assignment={a} /> : null}
            <Typography color="textSecondary" noWrap variant="caption">{rowMeta(a, now, compact)}</Typography>
          </Box>
          {/* Only work already started has progress worth a bar. */}
          {started(a) ? <Box sx={{ display: "flex", maxWidth: 260, mt: 0.75 }}><ProgressBar label="Tiến độ" percent={progressPercent(a)} /></Box> : null}
        </Box>
      </Box>
      <Box>{chip ? <Pill icon={<ScheduleRoundedIcon sx={{ fontSize: t.size.iconSm }} />} tone={CHIP_TONE[chip.tone]}>{chip.text}</Pill> : null}</Box>
      {compact ? null : <Box>{a.xpReward ? <Pill tone="info">{`+${formatViNumber(a.xpReward)} XP`}</Pill> : null}</Box>}
      <Box sx={{ textAlign: "right" }}><RowAction a={a} contained={contained} onOpen={onOpen} /></Box>
    </Box>
  );
}

/** One assignment on the phone: what it is on the left, its button on the right. A dated "Mở lúc …" button is too wide for that and goes under. */
export function TodoPhoneRow({ a, now, contained, showKind = false, onOpen }: { a: StudentDashboardAssignment; now: number; contained: boolean; showKind?: boolean; onOpen: (id: string) => void }) {
  const chip = dueChip(a, now);
  const today = chip?.tone === "warn" || chip?.tone === "error";
  const opens = opensLabel(a, now);
  const best = a.status === "submitted" ? countedScore10(a) : "";
  return (
    <Box data-design="todo-card" sx={{ alignItems: "center", columnGap: 1.5, display: "flex", flexWrap: opens ? "wrap" : "nowrap", px: 2, py: 1.5, rowGap: 1, "& + &": { borderColor: "divider", borderTopStyle: "solid", borderTopWidth: 1 } }}>
      <SubjectIcon assignment={a} size={36} />
      <Box sx={{ flex: "1 1 0", minWidth: 0 }}>
        <Typography sx={{ overflowWrap: "anywhere" }} variant="subtitle2">{a.title}</Typography>
        <Typography color="textSecondary" component="p" variant="caption">{metaLine(a, true, false)}</Typography>
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 0.75, mt: 0.5, "&:empty": { display: "none" } }}>
          {showKind ? <KindPill assignment={a} /> : null}
          {chip ? <Pill icon={<ScheduleRoundedIcon sx={{ fontSize: t.size.iconSm }} />} tone={CHIP_TONE[chip.tone]}>{today ? chip.text : dueShort(a, now)}</Pill> : null}
          {a.xpReward ? <Pill tone="info">{`+${formatViNumber(a.xpReward)} XP`}</Pill> : null}
          {best ? <Pill tone="ok">{`Cao nhất ${best}/10`}</Pill> : null}
        </Box>
      </Box>
      <Box sx={{ flexShrink: 0, ml: opens ? "48px" : 0 }}><RowAction a={a} contained={contained} onOpen={onOpen} short /></Box>
    </Box>
  );
}

function GroupHeader({ group, mobile }: { group: BoardGroup; mobile: boolean }) {
  return (
    <Box sx={{ alignItems: "baseline", display: "flex", gap: 1, justifyContent: "space-between", pb: 0.5, pt: mobile ? 1.5 : 2, px: mobile ? 2 : 2.5 }}>
      <Typography component="h3" variant="subtitle2">
        {group.label}
        {group.hint && !mobile ? <Typography color="textSecondary" component="span" variant="caption">{` · ${group.hint}`}</Typography> : null}
      </Typography>
      <Typography color="textSecondary" sx={{ whiteSpace: "nowrap" }} variant="caption">{groupSummary(group)}</Typography>
    </Box>
  );
}

/** Cần làm of one kind: the highlighted or started work as a card, then one line per assignment, practice grouped by urgency. */
export function TodoBoard({ containedId, focusId, items, kind, now, mobile, onOpen }: {
  /** The page's one contained button when no card holds it. */
  containedId?: string;
  /** The page's highlighted assignment; it may belong to the other kind. */
  focusId?: string;
  items: StudentDashboardAssignment[];
  kind: AssignmentKind;
  now: number;
  mobile: boolean;
  onOpen: (id: string) => void;
}) {
  const card = items.find((a) => a.id === focusId) ?? pickResume(items);
  // The card's work is not repeated in the list.
  const groups = groupTodo(items.filter((a) => a.id !== card?.id), now);
  const Row = mobile ? TodoPhoneRow : TodoRow;
  return (
    <>
      {card ? <FocusCard a={card} mobile={mobile} now={now} onOpen={onOpen} quiet={card.id !== focusId} /> : null}
      {groups.length ? (
        <Box sx={boardCardSx}>
          {groups.map((group) => (
            <Box key={group.key} sx={{ "& + &": { borderColor: "divider", borderTopStyle: "solid", borderTopWidth: 1 } }}>
              {/* One group of owed work needs no heading: the section already names it. */}
              {kind === "PRACTICE" && (groups.length > 1 || group.key === "redo") ? <GroupHeader group={group} mobile={mobile} /> : null}
              {group.items.map((a) => <Row key={a.id} a={a} contained={a.id === containedId} now={now} onOpen={onOpen} />)}
            </Box>
          ))}
        </Box>
      ) : null}
    </>
  );
}
