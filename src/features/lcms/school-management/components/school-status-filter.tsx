import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";

import type { SchoolStatusTone } from "@/features/lcms/school-management/components/school-list-parts";
import { isWorkingSchool, type SchoolStatus } from "@/features/lcms/school-management/types/school-management-types";

/** Wording and colour of each school status, shared by the list and the phone rows. */
export const schoolStatusMeta: Record<SchoolStatus, { label: string; tone: SchoolStatusTone }> = {
  active: { label: "Đang vận hành", tone: "success" },
  onboarding: { label: "Đang triển khai", tone: "warning" },
  paused: { label: "Tạm dừng", tone: "neutral" },
  archived: { label: "Đã lưu trữ", tone: "neutral" },
};

export type SchoolStatusFilter = "working" | "paused" | "archived" | "all";

export const SCHOOL_STATUS_FILTERS: Array<[SchoolStatusFilter, string]> = [
  ["working", "Đang hợp tác"],
  ["paused", "Tạm dừng"],
  ["archived", "Đã lưu trữ"],
  ["all", "Tất cả"],
];

export function matchesSchoolStatusFilter(school: { status: SchoolStatus }, filter: SchoolStatusFilter) {
  if (filter === "all") return true;
  return filter === "working" ? isWorkingSchool(school) : school.status === filter;
}

/** Directory status filter; defaults to the schools still working with ERG so paused/archived ones stay one click away. */
export function SchoolStatusFilterField({ onChange, value }: { onChange: (value: SchoolStatusFilter) => void; value: SchoolStatusFilter }) {
  return (
    <TextField
      label="Trạng thái"
      onChange={(event) => onChange(event.target.value as SchoolStatusFilter)}
      select
      size="small"
      sx={{ minWidth: 160 }}
      value={value}
    >
      {SCHOOL_STATUS_FILTERS.map(([option, label]) => <MenuItem key={option} value={option}>{label}</MenuItem>)}
    </TextField>
  );
}
