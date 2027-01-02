import { useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { useTheme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { useLocation, useNavigate } from "@tanstack/react-router";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ergCardSx } from "@/components/erg-mui/erg-card-parts";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { todayInput } from "@/domain/formatters/format-date";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { ConfirmPill, PanelState } from "../components/class-log-ui";
import { WeekLockNotice } from "../components/week-lock-notice";
import { absenteesText, classLogText } from "../domain/class-log-copy";
import { addDays, currentWeekStart, shortDateVi, weekdayVi, weekRangeLabel } from "../domain/class-log-week";
import { useConfirmWeek, useTeacherWeek } from "../hooks/use-class-log-queries";
import { dayDot, groupPeriods, lessonLines, whenText, type DayDot, type PeriodGroup } from "./lesson-report-mobile-model";
import { LessonReportPeriodSheet } from "./lesson-report-period-sheet";

const dots: Record<DayDot, string> = { ok: t.classLog.present.color, late: t.classLog.late.color, miss: t.statusTint.error.dot, none: "transparent" };
const DAYS_SHOWN = 6;
const stepSx = { bgcolor: "background.paper", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.control}px`, height: 44, width: 44 } as const;

/** Phone «Sổ đầu bài» (6.11): the week's unconfirmed periods first, with the lesson sheet and «Xác nhận». */
export function LessonReportMobile() {
  const [weekStart, setWeekStart] = useState(currentWeekStart);
  const [day, setDay] = useState("");
  const [editing, setEditing] = useState<PeriodGroup | null>(null);
  const [asking, setAsking] = useState(false);
  const query = useTeacherWeek(weekStart, "", "");
  const confirm = useConfirmWeek(weekStart);
  const week = query.data;
  const groups = week ? groupPeriods(week) : [];
  const shown = day ? groups.filter((g) => g.date === day) : groups;
  // what is owed leads, then the lessons nobody has to sign
  const todo = [...shown.filter((g) => owes(g)), ...shown.filter((g) => !g.confirmed && !owes(g))];
  const done = shown.filter((g) => g.confirmed);
  const firstOwed = todo.findIndex(owes);
  const today = todayInput();
  const navigate = useNavigate();
  const step = (days: number) => { setWeekStart(addDays(weekStart, days)); setDay(""); };

  const stats = week?.stats;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, px: 2, py: 2 }}>
      <Box component="header" sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
        <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography component="h1" sx={t.type.pageTitle}>Sổ đầu bài</Typography>
            <Typography color="text.secondary" sx={t.type.small}>
              {[week?.weekNo ? `Tuần ${week.weekNo}` : weekRangeLabel(weekStart, DAYS_SHOWN - 1), stats ? `đã xác nhận ${stats.confirmed} / ${stats.taught} tiết` : ""].filter(Boolean).join(" · ")}
            </Typography>
          </Box>
          <ErgIconButton label="Tuần trước" onClick={() => step(-7)} sx={stepSx}><ChevronLeftIcon /></ErgIconButton>
          <ErgIconButton label="Tuần sau" onClick={() => step(7)} sx={stepSx}><ChevronRightIcon /></ErgIconButton>
        </Box>
        <Box sx={{ display: "flex", gap: 0.75 }}>
          {Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(weekStart, i)).map((date) => {
            const on = date === day;
            const name = weekdayVi(date);
            return (
              <ButtonBase
                aria-label={`${name} ${shortDateVi(date)}`}
                aria-pressed={on}
                key={date}
                onClick={() => setDay(on ? "" : date)}
                sx={{ alignItems: "center", bgcolor: on ? t.color.primary : "background.paper", border: `1px solid ${on || date === today ? t.color.primary : t.color.border}`, borderRadius: `${t.radius.control}px`, color: on ? t.color.onPrimary : "text.primary", flex: 1, flexDirection: "column", gap: 0.25, height: 66, justifyContent: "center" }}
              >
                <Box component="span" sx={{ color: on ? "inherit" : "text.secondary", typography: "caption" }}>{`T${name.slice(-1)}`}</Box>
                <Box component="span" sx={{ typography: "subtitle1" }}>{date.slice(8, 10)}</Box>
                <Box component="span" sx={{ bgcolor: dots[dayDot(groups, date)], borderRadius: "50%", height: 6, width: 6 }} />
              </ButtonBase>
            );
          })}
        </Box>
      </Box>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
        <PanelState isError={query.isError} isPending={query.isPending} onRetry={() => void query.refetch()}>
          {week ? <WeekLockNotice week={week} /> : null}
          {groups.length === 0 ? <ErgEmptyState title={classLogText.emptyWeek} /> : null}
          {[...todo, ...done].map((g, i) => <PeriodCard confirming={confirm.isPending} group={g} key={g.key} onConfirm={() => setAsking(true)} onEdit={() => setEditing(g)} primary={i === firstOwed} />)}
        </PanelState>
        <ButtonBase onClick={() => void navigate({ href: teacherPath("/class-log?tab=class") })} sx={{ ...ergCardSx, justifyContent: "space-between", px: 2, py: 1.75 }}>
          <Typography component="span" variant="subtitle2">Mở sổ theo lớp</Typography>
          <ChevronRightIcon sx={{ color: "text.secondary" }} />
        </ButtonBase>
      </Box>
      {/* The server confirms the whole week at once, so the card says so before it happens (BUG-D-005). */}
      <ErgConfirmDialog confirmLabel="Xác nhận" description="Mọi tiết đã dạy trong tuần này sẽ được xác nhận cùng lúc, không chỉ tiết vừa chọn." loading={confirm.isPending} onCancel={() => setAsking(false)} onConfirm={() => confirm.mutate(undefined, { onSettled: () => setAsking(false) })} open={asking} title={`Xác nhận ${week?.stats?.pending ?? 0} tiết đã dạy trong tuần?`} />
      <LessonReportPeriodSheet group={editing} onClose={() => setEditing(null)} />
    </Box>
  );
}

const canConfirm = (g: PeriodGroup) => !g.confirmed && !g.upcoming && !g.locked;
const owes = (g: PeriodGroup) => canConfirm(g) && !g.backfilled;

function PeriodCard({ group, confirming, onEdit, onConfirm, primary }: { group: PeriodGroup; confirming: boolean; onEdit: () => void; onConfirm: () => void; primary: boolean }) {
  const absent = group.periods.flatMap((p) => p.absentees);
  const comment = group.periods.find((p) => p.comment)?.comment;
  const note = [absent.length ? `Vắng ${absenteesText(absent)}` : group.upcoming ? "" : "Đủ học sinh", comment].filter(Boolean).join(" · ");
  const blocked = group.locked ? classLogText.locked : group.started ? "" : classLogText.notStarted;
  return (
    <Box sx={{ ...ergCardSx, display: "flex", flexDirection: "column", gap: 0.5, p: 2 }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1, justifyContent: "space-between" }}>
        <Typography color="text.secondary" sx={t.type.small}>{`${whenText(group)} · ${group.className}`}</Typography>
        <ConfirmPill backfilled={group.backfilled} confirmed={group.confirmed} happened={!group.upcoming} late={group.late} />
      </Box>
      {lessonLines(group).map((line) => <Typography key={line} variant="subtitle1">{line}</Typography>)}
      {note || blocked ? <Typography color="text.secondary" sx={t.type.small}>{[note, blocked].filter(Boolean).join(" · ")}</Typography> : null}
      {blocked ? null : (
        <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
          <ErgButton aria-label={`Đổi bài dạy ${group.className}`} onClick={onEdit} sx={{ flex: 1, minHeight: 44 }} variant="outlined">Sửa bài, nhận xét</ErgButton>
          {/* A period is reported once it begins and confirmed only after it was taught. */}
          {canConfirm(group) ? <ErgButton loading={confirming} onClick={onConfirm} sx={{ flex: 1, minHeight: 44 }} variant={primary ? "contained" : "outlined"}>Xác nhận</ErgButton> : null}
        </Box>
      )}
    </Box>
  );
}

/** Teacher class-log route on a phone shows the report flow, unless `?tab=class|log` asks for the books. */
export function LessonReportMobileGate({ children }: { children: ReactNode }) {
  const isMobile = useMediaQuery(useTheme().breakpoints.down("md"), { noSsr: true });
  const tab = new URLSearchParams(useLocation().searchStr).get("tab");
  return isMobile && tab !== "class" && tab !== "log" ? <LessonReportMobile /> : <>{children}</>;
}
