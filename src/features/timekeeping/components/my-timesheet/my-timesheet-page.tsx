import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { useTimekeepingPath } from "@/features/timekeeping/components/timekeeping-paths";
import { FactList, MonthProgress } from "../month-facts";
import { MonthStepper } from "../month-stepper";
import { TimekeepingColumns, TimekeepingPage } from "../timekeeping-page";
import { useRequestsNav } from "../requests/use-requests-nav";
import { useTimekeepingMonth } from "../../api/timekeeping-query";
import { MyCongTabs } from "../../teaching/components/my-cong-tabs";
import { PunchCard } from "../punch/punch-card";
import { DayDetailPanel } from "./day-detail-page";
import { exportMyTimesheet } from "./export-timesheet";
import { MissingDayCard } from "./missing-day-card";
import { MonthCalendarGrid } from "./month-calendar-grid";
import { dayMonth, firstIssue, unitsVi } from "./timesheet-summary";

type MyTimesheetPageProps = {
  period: string;
  currentPeriod: string;
  /** Day on show: marked in the calendar. */
  selected?: string;
  /** Wide screens: the selected day replaces the summary in the side column. */
  panel?: boolean;
};

/** G04: month picker, calendar, the month in figures and the latest missing day. The month lives in `?period=`, the day in `?date=` (G05). */
export function MyTimesheetPage({ period, currentPeriod, selected, panel }: MyTimesheetPageProps) {
  const navigate = useNavigate();
  const toPath = useTimekeepingPath();
  const { data, isLoading, isError, refetch } = useTimekeepingMonth(period);
  const nav = useRequestsNav();
  const go = (path: string, replace = false) => void navigate({ href: toPath(path), replace });
  const setPeriod = (next: string) => go(`/timekeeping/timesheet?period=${next}`, true);

  const days = data?.days ?? [];
  const issue = firstIssue(days);
  const review = data?.locked ? "Đã chốt" : data?.reviewUntil ? `Rà soát đến ${dayMonth(data.reviewUntil)}, sau đó chốt` : "";

  const late = data?.lateCount ?? 0;

  return (
    <TimekeepingPage
      actions={
        <Box sx={{ display: "flex", gap: 1, "& > div": { flex: { xs: 1, md: "none" } } }}>
          <MonthStepper currentPeriod={currentPeriod} onPeriod={setPeriod} period={period} />
          <ErgButton disabled={!data} onClick={() => data && void exportMyTimesheet(data, period)} startIcon={<FileDownloadOutlinedIcon />} variant="outlined">Xuất Excel</ErgButton>
        </Box>
      }
      section="timesheet"
      title="Công của tôi"
    >
      <MyCongTabs period={period} tab="days" />
      {isError ? (
        <ErgErrorState action={<ErgButton onClick={() => void refetch()} variant="outlined">Tải lại</ErgButton>} description="Không tải được bảng công." title="Có lỗi xảy ra" />
      ) : isLoading || !data ? (
        <ErgSkeleton height={320} />
      ) : (
        <TimekeepingColumns
          side={panel && selected ? (
            <DayDetailPanel date={selected} />
          ) : (
            <>
              {issue ? <MissingDayCard issue={issue} locked={Boolean(data.locked)} onExplain={(date) => nav.toForm("explanation", date)} onOpenRequest={(id) => nav.toDetail(id)} /> : null}
              <PunchCard sx={{ display: "grid", gap: 1.5, pb: { lg: 1 }, px: { md: 2.5 } }}>
                <Box>
                  <Typography component="h2" variant="h6">Tổng kết tháng</Typography>
                  {review ? <Typography color="text.secondary" component="div" variant="caption">{review}</Typography> : null}
                </Box>
                <MonthProgress month={data} />
                <FactList
                  facts={[
                    { label: "Tiết dạy", value: `${data.periods ?? 0} tiết` },
                    { label: late > 0 ? `Đi muộn ${data.lateMinutes ?? 0} phút` : "Đi muộn", value: `${late} lần`, warn: late > 0 },
                    { label: "Phép năm còn", value: `${unitsVi(data.annualLeaveRemaining)} ngày` },
                  ]}
                />
              </PunchCard>
            </>
          )}
        >
          <PunchCard sx={{ overflow: "hidden", p: 0 }}>
            <MonthCalendarGrid days={days} onSelect={(date) => go(`/timekeeping/timesheet?date=${date}`, panel)} period={period} selected={selected} />
          </PunchCard>
        </TimekeepingColumns>
      )}
    </TimekeepingPage>
  );
}
