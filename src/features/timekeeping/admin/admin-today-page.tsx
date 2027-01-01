import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import Box from "@mui/material/Box";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";

import { formatDateVi, formatTimeVi, isIsoDate, todayInput } from "@/domain/formatters/format-date";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { adminPath } from "@/platform/workspaces/workspace-paths";
import { useAdminToday, useTimekeepingSchools } from "../api/timekeeping-admin-query";
import { useCompanySettings } from "../api/timekeeping-config-query";
import type { ActionItem } from "../api/timekeeping-types";
import { hhmm, weekdayDateVi } from "../components/punch/punch-format";
import { ActionItemsCard } from "./action-items-card";
import { BySiteCard } from "./by-site-card";
import { exportTodayPunches } from "./export-timesheet";
import { PunchInHistogram } from "./punch-in-histogram";
import { PunchReviewDialog } from "./punch-review-dialog";
import { RecentPunchesTable } from "./recent-punches-table";
import { RemindedTodayCard } from "./reminded-today-card";
import { SchoolFilter } from "./school-filter";
import { SchoolPunchTodayCard } from "./school-punch-today-card";
import { TodayPeopleCard } from "./today-people-card";
import { TodayKpiRow } from "./today-kpi-row";
import { useAdminSearch } from "./use-admin-search";

const APPROVALS = "/employees/teacher-absence";

/** A01: who has punched today, who has not, and what needs action. Filters live in `?schoolId=&date=`. */
export function AdminTodayPage() {
  const { search, update } = useAdminSearch("/employees/timekeeping");
  const { canButton, canOpen } = useMyAccess();
  const navigate = useNavigate();
  const schools = useTimekeepingSchools();
  const schoolId = search.schoolId ?? "";
  const today = todayInput();
  const date = search.date && isIsoDate(search.date) ? search.date : today;
  const { data: answer, isPlaceholderData, isLoading, isError, refetch, dataUpdatedAt } = useAdminToday(schoolId, date);
  // The hook keeps the previous day's or school's answer while the next one loads: never show, act on or export it here.
  const data = isPlaceholderData ? undefined : answer;
  // The dashboard carries no shift: today's company shift. Past days get no line (the API cannot say what applied), nor does a viewer who cannot configure.
  const weekday = new Date(`${date}T00:00:00`).getDay() || 7;
  const shifts = useCompanySettings(canButton("admin.timekeeping_settings", "manage")).data?.shifts;
  const shift = date === today ? shifts?.find((item) => item.active && item.weekdays?.includes(weekday)) : undefined;
  const [reviewing, setReviewing] = useState<ActionItem | null>(null);
  const go = (href: string) => void navigate({ href: adminPath(href) });
  const updated = dataUpdatedAt ? formatTimeVi(new Date(dataUpdatedAt)) : "";
  const siteCount = schools.data?.length;
  const description = [weekdayDateVi(new Date(`${date}T00:00:00`)), siteCount === undefined ? "" : `${siteCount} cơ sở`, updated ? `cập nhật ${updated}` : ""].filter(Boolean).join(" · ");

  return (
    <Box sx={{ display: "grid", gap: 2, px: { xs: 2, sm: 3 }, py: 2 }}>
      <ErgPageHeader
        description={description}
        primaryAction={
          <>
            <ErgButton disabled={!data} onClick={() => data && void exportTodayPunches(data.recentPunches ?? [], date, schools.data ?? [])} startIcon={<FileDownloadOutlinedIcon />} variant="outlined">Xuất Excel</ErgButton>
            {/* Nothing waiting: the link stays, but no longer shouts as the page action. */}
            {canOpen(adminPath(APPROVALS)) ? <ErgButton onClick={() => go(APPROVALS)} variant={data?.pendingRequests ? "contained" : "outlined"}>Duyệt đơn · {data?.pendingRequests ?? 0}</ErgButton> : null}
          </>
        }
        title={date === today ? "Chấm công hôm nay" : `Chấm công ngày ${formatDateVi(date)}`}
      />
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
        <SchoolFilter allowAll onChange={(next) => update({ schoolId: next })} schools={schools.data ?? []} value={schoolId} />
        <LocalizationProvider adapterLocale="vi" dateAdapter={AdapterDayjs}>
          <DatePicker
            disableFuture
            format="DD/MM/YYYY"
            label="Ngày"
            onChange={(value) => { if (value?.isValid()) update({ date: value.format("YYYY-MM-DD") }); }}
            slotProps={{ textField: { size: "small", sx: { width: { xs: "100%", sm: 170 } } } }}
            value={dayjs(date)}
          />
        </LocalizationProvider>
      </Box>
      {isError ? (
        <ErgErrorState action={<ErgButton onClick={() => void refetch()} variant="outlined">Tải lại</ErgButton>} description="Không tải được dữ liệu chấm công." title="Có lỗi xảy ra" />
      ) : isLoading || !data ? (
        <ErgSkeleton height={360} />
      ) : (
        <>
          <TodayKpiRow data={data} />
          <TodayPeopleCard key={`${schoolId}:${date}`} data={data} isToday={date === today} schools={schools.data ?? []} />
          <SchoolPunchTodayCard date={date} isToday={date === today} key={`school:${schoolId}:${date}`} schoolId={schoolId} />
          {date === today ? <RemindedTodayCard key={`reminded:${schoolId}`} reminders={data.reminders} /> : null}
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "3fr 2fr" } }}>
            <PunchInHistogram buckets={data.inBuckets ?? []} shiftStart={hhmm(shift?.startTime) || undefined} />
            <ActionItemsCard
              items={data.actionItems ?? []}
              reminders={data.reminders}
              people={data.people}
              isToday={date === today}
              onReview={setReviewing}
              onOpen={canOpen(adminPath(APPROVALS)) ? (item) => go(`${APPROVALS}?id=${encodeURIComponent(item.targetId ?? "")}`) : undefined}
              onView={() => go(`/employees/timesheet${schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : ""}`)}
            />
          </Box>
          <RecentPunchesTable punches={data.recentPunches ?? []} schools={schools.data ?? []} updatedAt={updated} />
          <BySiteCard sites={data.bySite ?? []} />
          {reviewing ? <PunchReviewDialog item={reviewing} onClose={() => setReviewing(null)} punch={data.recentPunches?.find((p) => p.id === reviewing.targetId)} /> : null}
        </>
      )}
    </Box>
  );
}
