import PlayCircleOutlineRoundedIcon from "@mui/icons-material/PlayCircleOutlineRounded";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import { formatTimeVi } from "@/domain/formatters/format-date";
import { formatViNumber } from "@/domain/student-tier/tiers";
import { KindPill, Pill, ProgressBar, SubjectIcon, boardCardSx, rowButtonSx, type PillTone } from "@/features/elearning/student-dashboard/components/student-assignment-parts";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import {
  countedScore10, dueChip, dueClock, dueShort, groupSummary, groupTodo, opensLabel, pickResume, progressPercent, type BoardGroup,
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

function metaLine(a: StudentDashboardAssignment, mobile: boolean): string {
  const test = a.kind === "TEST";
  const minutes = a.estimatedMinutes ? (test ? `${a.estimatedMinutes} phút` : `khoảng ${a.estimatedMinutes} phút`) : "";
  return [a.subjectLabel, a.totalQuestions ? `${a.totalQuestions} câu` : "", mobile ? "" : minutes, test ? (a.retakeGranted ? "Giáo viên cho làm lại" : "Chỉ được làm 1 lần") : ""].filter(Boolean).join(" · ");
}

/** Second line of a web row: what it is, where the student stands, when it is due. */
function rowMeta(a: StudentDashboardAssignment, now: number, compact: boolean): string {
  const best = countedScore10(a);
  const state = a.status === "submitted" ? `đã nộp${best ? `, cao nhất ${best}/10` : ""}` : started(a) ? `đang làm ${a.answeredCount}/${a.totalQuestions}` : "";
  const clock = a.status === "submitted" ? "" : dueClock(a, now);
  return [metaLine(a, false), state, clock ? `hạn ${clock}` : "", compact && a.xpReward ? `+${formatViNumber(a.xpReward)} XP` : ""].filter(Boolean).join(" · ");
}

function RowAction({ a, contained, onOpen }: { a: StudentDashboardAssignment; contained: boolean; onOpen: (id: string) => void }) {
  const opens = opensLabel(a, useServerNow());
  return (
    <Button disabled={!a.quizId || Boolean(opens)} onClick={() => onOpen(a.id)} size="small" sx={rowButtonSx} variant={contained ? "contained" : "outlined"}>
      {opens || actionLabel(a)}
    </Button>
  );
}

/**
 * The one highlighted assignment: "Đang làm dở" on Bài tập (H10 / H02c), "Làm tiếp theo" on the overview.
 * It owns the single contained button of the screen, recoloured white on the primary card.
 */
export function FocusCard({ a, now, mobile, onOpen }: { a: StudentDashboardAssignment; now: number; mobile: boolean; onOpen: (id: string) => void }) {
  const doing = started(a);
  const opens = opensLabel(a, now);
  const total = a.totalQuestions ?? 0;
  const left = doing && a.estimatedMinutes ? Math.max(1, Math.round((a.estimatedMinutes * (total - (a.answeredCount ?? 0))) / total)) : null;
  const clock = dueClock(a, now);
  const progress = `${a.answeredCount}/${total} câu`;
  const sub = (doing
    ? [mobile ? progress : `Đã làm ${progress}`, left ? `còn khoảng ${left} phút` : "", clock ? `hạn ${clock}` : "", mobile ? "" : a.teacherName]
    : [total ? `${total} câu` : "", a.estimatedMinutes ? `khoảng ${a.estimatedMinutes} phút` : "", clock ? `hạn ${clock}` : "", a.kind === "TEST" ? (a.retakeGranted ? "giáo viên cho làm lại" : "chỉ làm 1 lần") : ""]
  ).filter(Boolean).join(" · ");
  const eyebrow = doing ? "Đang làm dở" : a.kind === "TEST" ? "Bài kiểm tra" : "Làm tiếp theo";
  const xp = a.xpReward ? (mobile || !a.dueAt ? `+${a.xpReward} XP` : `+${a.xpReward} XP nếu nộp trước ${formatTimeVi(a.dueAt)}`) : "";
  const action = (
    <Button disabled={!a.quizId || Boolean(opens)} onClick={() => onOpen(a.id)} sx={{ bgcolor: "background.paper", color: "primary.main", minHeight: mobile ? 44 : 52, px: mobile ? 3 : 4, whiteSpace: "nowrap", "&:hover": { bgcolor: t.color.primarySofter } }} variant="contained">
      {opens || actionLabel(a)}
    </Button>
  );
  const xpPill = xp ? (
    <Box component="span" sx={{ alignItems: "center", bgcolor: ergAlpha(t.color.onPrimary, 0.2), borderRadius: `${t.radius.chip}px`, display: "inline-flex", gap: 0.5, minHeight: 24, px: 1.25, ...t.type.label, whiteSpace: "nowrap" }}>
      <BoltRoundedIcon sx={{ fontSize: t.size.iconMd }} />{xp}
    </Box>
  ) : null;
  return (
    <Box data-design="resume-card" sx={{ bgcolor: "primary.main", borderRadius: `${t.radius.shell}px`, color: "primary.contrastText", display: "flex", flexDirection: mobile ? "column" : "row", gap: 2, justifyContent: "space-between", p: mobile ? 2 : 3 }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="p" sx={{ alignItems: "center", display: "flex", gap: 0.75, textTransform: "uppercase", ...(mobile ? t.type.label : null) }} variant="caption">
          <PlayCircleOutlineRoundedIcon sx={{ fontSize: t.size.iconMd }} />{`${eyebrow}${a.subjectLabel ? ` · ${a.subjectLabel}` : ""}`}
        </Typography>
        <Typography component="h2" sx={{ my: mobile ? 0.5 : 1 }} variant={mobile ? "h4" : "h2"}>{a.title}</Typography>
        <Typography sx={{ opacity: 0.9, ...(mobile ? t.type.small : null) }} variant="body2">{sub}</Typography>
        {doing ? (
          <Box sx={{ bgcolor: ergAlpha(t.color.onPrimary, 0.25), borderRadius: `${t.radius.chip}px`, height: mobile ? 6 : 8, maxWidth: 460, mt: mobile ? 1.5 : 1, overflow: "hidden" }}>
            <Box sx={{ bgcolor: "primary.contrastText", height: "100%", width: `${progressPercent(a)}%` }} />
          </Box>
        ) : null}
      </Box>
      {mobile ? (
        <Box sx={{ alignItems: "center", display: "flex", justifyContent: "space-between" }}>{xpPill}{action}</Box>
      ) : (
        <Box sx={{ alignItems: "flex-end", display: "flex", flexDirection: "column", gap: 1.5, justifyContent: "space-between" }}>{xpPill}{action}</Box>
      )}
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
            <KindPill assignment={a} />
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

function MobileCard({ a, now, contained, onOpen }: { a: StudentDashboardAssignment; now: number; contained: boolean; onOpen: (id: string) => void }) {
  const chip = dueChip(a, now);
  const today = chip?.tone === "warn";
  return (
    <Box data-design="todo-card" sx={{ ...boardCardSx, p: 2 }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.5 }}>
        <SubjectIcon assignment={a} />
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle2">{a.title}</Typography>
          <Typography color="textSecondary" variant="caption">{metaLine(a, true)}</Typography>
        </Box>
      </Box>
      {/* Wraps at 390px so the button keeps one line and stays inside the card. */}
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, mt: 0.75 }}>
        <KindPill assignment={a} />
        {chip ? <Pill icon={<ScheduleRoundedIcon sx={{ fontSize: t.size.iconSm }} />} tone={today ? "warn" : "muted"}>{today ? chip.text : dueShort(a, now)}</Pill> : null}
        {a.xpReward ? <Pill tone="info">{`+${formatViNumber(a.xpReward)} XP`}</Pill> : null}
        <Box sx={{ ml: "auto", whiteSpace: "nowrap" }}><RowAction a={a} contained={contained} onOpen={onOpen} /></Box>
      </Box>
    </Box>
  );
}

function GroupHeader({ group, mobile }: { group: BoardGroup; mobile: boolean }) {
  if (mobile) {
    return (
      <Box sx={{ alignItems: "center", display: "flex", justifyContent: "space-between", px: 0.5, py: 0.5 }}>
        <Typography color="textSecondary" sx={{ textTransform: "uppercase" }} variant="caption">{group.label}</Typography>
        <Typography color="textSecondary" variant="caption">{groupSummary(group)}</Typography>
      </Box>
    );
  }
  return (
    <Box sx={{ alignItems: "baseline", display: "flex", gap: 1, justifyContent: "space-between", pb: 0.5, pt: 2, px: 2.5 }}>
      <Typography component="h2" variant="subtitle2">
        {group.label}
        {group.hint ? <Typography color="textSecondary" component="span" variant="caption">{` · ${group.hint}`}</Typography> : null}
      </Typography>
      <Typography color="textSecondary" variant="caption">{groupSummary(group)}</Typography>
    </Box>
  );
}

/** Cần làm (H10 web / H02c mobile): the started work as a card, then one line per assignment grouped by urgency. */
export function TodoBoard({ items, now, mobile, onOpen }: { items: StudentDashboardAssignment[]; now: number; mobile: boolean; onOpen: (id: string) => void }) {
  const resume = pickResume(items);
  // The resumed work is the card above, so the list does not repeat it.
  const groups = groupTodo(resume ? items.filter((a) => a.id !== resume.id) : items, now);
  // Without a started assignment the first startable row carries the page's contained button.
  const containedId = resume ? undefined : items.find((a) => a.quizId && !opensLabel(a, now))?.id;
  const rowProps = (a: StudentDashboardAssignment) => ({ a, contained: a.id === containedId, now, onOpen });
  return (
    <>
      {resume ? <FocusCard a={resume} mobile={mobile} now={now} onOpen={onOpen} /> : null}
      {mobile ? (
        groups.map((group) => (
          <Box key={group.key} sx={{ display: "grid", gap: 1 }}>
            <GroupHeader group={group} mobile />
            {group.items.map((a) => <MobileCard key={a.id} {...rowProps(a)} />)}
          </Box>
        ))
      ) : groups.length ? (
        <Box sx={boardCardSx}>
          {groups.map((group) => (
            <Box key={group.key} sx={{ "& + &": { borderTop: 1, borderColor: "divider" } }}>
              {/* One group needs no heading: the page title already says what the list is. */}
              {groups.length > 1 ? <GroupHeader group={group} mobile={false} /> : null}
              {group.items.map((a) => <TodoRow key={a.id} {...rowProps(a)} />)}
            </Box>
          ))}
        </Box>
      ) : null}
      {!mobile && items.length ? (
        <Typography color="textSecondary" variant="caption">
          Bài luyện tập làm lại bao nhiêu lần cũng được, tính điểm cao nhất. Bài kiểm tra chỉ làm 1 lần. Cách tính XP có ở mục Rank.
        </Typography>
      ) : null}
    </>
  );
}
