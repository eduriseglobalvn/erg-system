import AlarmIcon from "@mui/icons-material/Alarm";
import BeachAccessIcon from "@mui/icons-material/BeachAccess";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CoPresentIcon from "@mui/icons-material/CoPresent";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import TodayIcon from "@mui/icons-material/Today";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { todayInput } from "@/domain/formatters/format-date";
import { useTimekeepingPath } from "@/features/timekeeping/components/timekeeping-paths";
import { MonthFigures } from "../month-facts";
import { TimekeepingColumns, TimekeepingPage } from "../timekeeping-page";
import { useRequestsNav } from "../requests/use-requests-nav";
import { useMyRequests } from "../../api/timekeeping-request-query";
import { useTimekeepingMonth, useTimekeepingToday } from "../../api/timekeeping-query";
import type { MonthDay } from "../../model/month-day";
import { MyCongTabs } from "../../teaching/components/my-cong-tabs";
import { PunchCard } from "../punch/punch-card";
import { DayDetailPanel } from "./day-detail-page";
import { exportMyTimesheet } from "./export-timesheet";
import { MissingDayCard } from "./missing-day-card";
import { MonthCalendarGrid } from "./month-calendar-grid";
import { dayMonth, firstIssue, monthLabel, shiftPeriod, unitsVi } from "./timesheet-summary";

type MyTimesheetPageProps = { period: string; currentPeriod: string; /** Day opened with `?date=`. */ selected?: string };

/** G04 and G05: the month as a calendar, its figures, and the chosen day beside it (under it on narrow screens). The month lives in `?period=`, the day in `?date=`. */
export function MyTimesheetPage({ period, currentPeriod, selected }: MyTimesheetPageProps) {
  const navigate = useNavigate();
  const toPath = useTimekeepingPath();
  const { data, isLoading, isError, refetch } = useTimekeepingMonth(period);
  const { data: today } = useTimekeepingToday();
  const requests = useMyRequests("PENDING").data?.items;
  const nav = useRequestsNav();
  const go = (path: string) => void navigate({ href: toPath(path), replace: true });
  const setPeriod = (next: string) => go(`/timekeeping/timesheet?period=${next}`);

  // Under the calendar on a phone: bring the day just tapped into view.
  const detail = useRef<HTMLDivElement>(null);
  const ready = Boolean(data);
  useEffect(() => {
    if (selected && ready && (detail.current?.getBoundingClientRect().top ?? 0) > window.innerHeight * 0.6) detail.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }, [ready, selected]);

  const days = data?.days ?? [];
  // The day's record is made at night: until then today shows the check-in the server already has.
  const running = period === currentPeriod && today?.in && !today.out ? today : undefined;
  const shownDays: readonly MonthDay[] = running
    ? [...days.filter((day) => day.date !== running.date), { date: running.date, status: "FULL", running: true, inTime: running.in?.serverTime, periodCount: running.periods?.length }]
    : days;
  const issue = firstIssue(days);
  const late = data?.lateCount ?? 0;
  const shownDay = selected ?? (period === currentPeriod ? todayInput() : days.findLast((day) => day.status && day.status !== "OFF")?.date);
  const otherIssue = issue && issue.date !== shownDay ? issue : null;
  const review = data?.locked ? "Đã chốt" : data?.reviewUntil ? `Rà soát đến ${dayMonth(data.reviewUntil)}, sau đó chốt` : "";

  const missing = otherIssue ? <MissingDayCard issue={otherIssue} locked={Boolean(data?.locked)} onExplain={(date) => nav.toForm("explanation", date)} onOpenRequest={(id) => nav.toDetail(id)} /> : null;

  return (
    <TimekeepingPage section="timesheet" title="Công của tôi">
      <MyCongTabs period={period} tab="days" />
      {isError ? (
        <ErgErrorState action={<ErgButton onClick={() => void refetch()} variant="outlined">Tải lại</ErgButton>} description="Không tải được bảng công." title="Có lỗi xảy ra" />
      ) : isLoading || !data ? (
        <ErgSkeleton height={320} />
      ) : (
        <>
          <MonthFigures
            figures={[
              { icon: <EventAvailableIcon />, label: `/ ${unitsVi(data.standardUnits)} công`, value: unitsVi(data.actualUnits), tone: "success" },
              { icon: <CoPresentIcon />, label: "tiết dạy", value: String(data.periods ?? 0), tone: "info" },
              { icon: <AlarmIcon />, label: "lần muộn", value: String(late), tone: late > 0 ? "warning" : "neutral" },
              { icon: <BeachAccessIcon />, label: "phép còn", value: unitsVi(data.annualLeaveRemaining), tone: "info" },
            ]}
          />
          <TimekeepingColumns
            side={
              <>
                {selected ? null : missing}
                {shownDay ? <Box ref={detail} sx={{ scrollMarginTop: 16 }}><DayDetailPanel date={shownDay} explainVariant={otherIssue ? "outlined" : "contained"} /></Box> : null}
                {selected ? missing : null}
              </>
            }
          >
            <PunchCard sx={{ overflow: "hidden", p: 0 }}>
              <Box sx={{ alignItems: "center", display: "flex", gap: { xs: 0, md: 0.5 }, pl: 2, pr: 1, py: 1.25 }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography component="h2" variant="h3">{monthLabel(period)}</Typography>
                  {review ? <Typography color="text.secondary" component="div" variant="caption">{review}</Typography> : null}
                </Box>
                {period !== currentPeriod || selected ? <ErgIconButton label="Về hôm nay" onClick={() => setPeriod(currentPeriod)}><TodayIcon /></ErgIconButton> : null}
                <ErgIconButton label="Tháng trước" onClick={() => setPeriod(shiftPeriod(period, -1))}><ChevronLeftIcon /></ErgIconButton>
                <ErgIconButton disabled={period >= currentPeriod} label="Tháng sau" onClick={() => setPeriod(shiftPeriod(period, 1))}><ChevronRightIcon /></ErgIconButton>
                <ErgIconButton disabled={!data} label="Xuất Excel" onClick={() => data && void exportMyTimesheet(data, period)}><FileDownloadOutlinedIcon /></ErgIconButton>
              </Box>
              <MonthCalendarGrid days={shownDays} onSelect={(date) => go(`/timekeeping/timesheet?date=${date}`)} period={period} requests={requests} selected={shownDay} />
            </PunchCard>
          </TimekeepingColumns>
        </>
      )}
    </TimekeepingPage>
  );
}
