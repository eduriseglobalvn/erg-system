import type { ReactNode } from "react";

import {
  TeacherTimekeepingApprovalsRoute,
  TeacherTimekeepingHomeRoute,
  TeacherTimekeepingPunchRoute,
  TeacherTimekeepingRequestsRoute,
  TeacherTimekeepingTimesheetRoute,
} from "@/features/timekeeping/components/timekeeping-route-pages";
import { TimekeepingPathProvider } from "@/features/timekeeping/components/timekeeping-paths";
import { amsPath } from "@/features/ams/utils/ams-format";
import { teacherPath } from "@/platform/workspaces/workspace-paths";

// Same screens as the teacher workspace, linked inside /ams. Class-log and attendance links stay in the teacher workspace.
const toAmsPath = (pathname: string) => (pathname.startsWith("/timekeeping") ? amsPath(pathname) : teacherPath(pathname));

const inAms = (children: ReactNode) => <TimekeepingPathProvider value={toAmsPath}>{children}</TimekeepingPathProvider>;

export const AmsTimekeepingHomePage = () => inAms(<TeacherTimekeepingHomeRoute />);
export const AmsTimekeepingPunchPage = () => inAms(<TeacherTimekeepingPunchRoute />);
export const AmsTimekeepingTimesheetPage = () => inAms(<TeacherTimekeepingTimesheetRoute />);
export const AmsTimekeepingRequestsPage = () => inAms(<TeacherTimekeepingRequestsRoute />);
export const AmsTimekeepingApprovalsPage = () => inAms(<TeacherTimekeepingApprovalsRoute />);
