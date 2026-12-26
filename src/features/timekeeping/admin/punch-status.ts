import { formatTimeVi } from "@/domain/formatters/format-date";
import type { RecentPunch } from "../api/timekeeping-types";
import { methodLabel } from "../components/punch/punch-format";
import type { SchoolOption } from "./school-filter";

type Status = NonNullable<RecentPunch["status"]>;

export const PUNCH_STATUS: Record<Status, { label: string; tone: "success" | "warning" | "info" | "error" }> = {
  VALID: { label: "Hợp lệ", tone: "success" },
  FLAGGED: { label: "Cần xem", tone: "warning" },
  PENDING_REVIEW: { label: "Chờ duyệt", tone: "info" },
  REJECTED: { label: "Từ chối", tone: "error" },
};

/** RecentPunch carries no `method`: a web punch is the one that is neither remote nor tied to a site. */
export const punchMethod = (punch: RecentPunch) => (punch.remote ? "REMOTE" : punch.siteName ? "GPS" : "WEB");

/** "Cách chấm" column. Text, so it is readable without colour. */
export const verifyText = (punch: RecentPunch) => `${methodLabel(punchMethod(punch))}${punch.hasPhoto ? " · Ảnh" : ""}`;

/** "07:12 · Vào" */
export const punchTimeText = (punch: RecentPunch) => `${formatTimeVi(punch.time)} · ${punch.direction === "OUT" ? "Ra" : "Vào"}`;

/** Where a punch belongs: its site, else (a normal punch has none) the school. */
export const punchPlace = (punch: RecentPunch, schools: readonly SchoolOption[]) =>
  punch.siteName || schools.find((school) => school.id === punch.schoolId)?.name || "";
