import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { useSearch } from "@tanstack/react-router";

import { isIsoDate } from "@/domain/formatters/format-date";
import { ApprovalsPage } from "../admin/approvals/approvals-page";
import { DaysOffPage } from "../admin/days-off/days-off-page";
import { AdminTimesheetPage } from "../admin/admin-timesheet-page";
import { TimekeepingSettingsPage } from "../admin/settings/timekeeping-settings-page";
import { AdminTimekeepingMobile } from "../admin/admin-timekeeping-mobile";
import { AdminTodayPage } from "../admin/admin-today-page";
import { MyTimesheetPage } from "./my-timesheet/my-timesheet-page";
import { MyTeachingPage } from "../teaching/components/my-teaching-page";
import { TeachingHoursPage } from "../teaching/components/teaching-hours-page";
import { RequestsScreen } from "./requests/requests-screen";
import { PunchTodayPage } from "./punch/punch-today-page";
import { periodOf } from "./punch/punch-format";
import { PunchVerifyPage } from "./punch/punch-verify-page";

export function TeacherTimekeepingHomeRoute() {
  return <PunchTodayPage />;
}

export function TeacherTimekeepingPunchRoute() {
  return <PunchVerifyPage />;
}

/** G04 month calendar; `?date=yyyy-MM-dd` chooses the day shown with it (G05). */
export function TeacherTimekeepingTimesheetRoute() {
  const search = useSearch({ strict: false }) as { date?: unknown; period?: unknown; month?: unknown; tab?: unknown };
  const date = typeof search.date === "string" && isIsoDate(search.date) ? search.date : undefined;
  const currentPeriod = periodOf(new Date());
  const period = [search.period, search.month].find((v): v is string => typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v)) ?? currentPeriod;
  if (search.tab === "periods" && !date) return <MyTeachingPage period={period} />;
  return <MyTimesheetPage currentPeriod={currentPeriod} period={date ? date.slice(0, 7) : period} selected={date} />;
}

/** G06 list; `?new=`, `?edit=` and `?id=` switch the same route to G07–G10 (see RequestsScreen). */
export function TeacherTimekeepingRequestsRoute() {
  return <RequestsScreen />;
}

export function AdminTimekeepingTodayRoute() {
  // noSsr: read the real width on the first render, so a phone never mounts the desktop board first.
  const isMobile = useMediaQuery(useTheme().breakpoints.down("md"), { noSsr: true });
  return isMobile ? <AdminTimekeepingMobile /> : <AdminTodayPage />;
}

export function AdminTeachingHoursRoute() {
  return <TeachingHoursPage />;
}

export function AdminTimesheetRoute() {
  return <AdminTimesheetPage />;
}

export function AdminTimekeepingApprovalsRoute() {
  return <ApprovalsPage />;
}

export function AdminDaysOffRoute() {
  return <DaysOffPage />;
}

export function AdminTimekeepingSettingsRoute() {
  return <TimekeepingSettingsPage />;
}
