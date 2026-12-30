import { toast } from "sonner";

import { foldSearchText } from "@/domain/formatters/search-text";
import { attendanceRate, change, type Change, didRate, lastWeek, quality, type QualityLevel, qualityLevel, qualityTrend, QUALITY_META } from "@/features/lcms/school-management/monitoring/monitor-model";
import type { MonitorUnit } from "@/features/lcms/school-management/monitoring/training-monitor-api";
import { isWorkingSchool, type PartnerSchool } from "@/features/lcms/school-management/types/school-management-types";
import { schoolTypeMeta } from "@/features/lcms/school-management/types/school-type-config";

export type DirectoryState = "archived" | "paused" | "working";
export type DirectoryOrder = "best" | "first" | "name";
export type DirectoryMark = "all" | "missing" | Exclude<QualityLevel, "none">;

export type DirectoryRow = {
  attendance: number | null;
  classes: number;
  did: number | null;
  level: QualityLevel;
  /** Classes without a teacher in charge; null until the figures are in. */
  missingTeachers: number | null;
  quality: number | null;
  school: PartnerSchool;
  step: Change | null;
  students: number;
  /** What the office still has to do for this school, "" when nothing. */
  todo: string;
  trend: Array<number | null>;
  /** "THCS · Quận 1" */
  where: string;
};

export const stateOf = (school: PartnerSchool): DirectoryState => (isWorkingSchool(school) ? "working" : school.status === "archived" ? "archived" : "paused");

/** The school list joined with the training figures; without them (or for a paused school) the row simply has no rating. */
export function directoryRows(schools: ReadonlyArray<PartnerSchool>, units: ReadonlyArray<MonitorUnit> | undefined): DirectoryRow[] {
  const byId = new Map(units?.map((unit) => [unit.id, unit]));
  return schools.map((school) => {
    const working = isWorkingSchool(school);
    const unit = working ? byId.get(school.id) : undefined;
    const week = unit ? lastWeek(unit) : undefined;
    const trend = unit ? qualityTrend(unit.weeks) : [];
    const now = week ? quality(week) : null;
    const missingTeachers = unit ? unit.classCount - unit.classesWithTeacher : null;
    const classes = school.classCount ?? school.classes.length;
    const unscheduled = working && school.scheduledClassCount !== undefined ? Math.max(0, classes - school.scheduledClassCount) : 0;
    return {
      attendance: week ? attendanceRate(week) : null,
      classes,
      did: week ? didRate(week) : null,
      level: qualityLevel(now),
      missingTeachers,
      quality: now,
      school,
      step: change(now, trend.find((value) => value !== null) ?? null, true),
      students: school.studentCount ?? 0,
      todo: missingTeachers ? `${missingTeachers} lớp chưa có giáo viên` : unscheduled ? `${unscheduled} lớp chưa có lịch dạy` : working && !classes ? "Chưa có lớp" : "",
      trend,
      where: [schoolTypeMeta[school.schoolType]?.shortLabel, school.district, school.status === "onboarding" ? "Đang triển khai" : null].filter(Boolean).join(" · "),
    };
  });
}

export const matchesMark = (row: DirectoryRow, mark: DirectoryMark) => (mark === "all" ? true : mark === "missing" ? Boolean(row.missingTeachers) : row.level === mark);

export function searchRows(rows: ReadonlyArray<DirectoryRow>, { district, search, state }: { district: string; search: string; state: DirectoryState }) {
  const wanted = foldSearchText(search);
  return rows.filter(({ school, where }) => stateOf(school) === state && (!district || school.district === district) && foldSearchText(`${school.name} ${school.code} ${where}`).includes(wanted));
}

/** "first" puts the weakest school on top; schools without a rating come last either way. */
export function orderRows(rows: ReadonlyArray<DirectoryRow>, order: DirectoryOrder) {
  const byName = (a: DirectoryRow, b: DirectoryRow) => a.school.name.localeCompare(b.school.name, "vi", { numeric: true });
  return [...rows].sort((a, b) => {
    if (order === "name") return byName(a, b);
    if (a.quality === null || b.quality === null) return Number(a.quality === null) - Number(b.quality === null) || byName(a, b);
    return (order === "first" ? a.quality - b.quality : b.quality - a.quality) || byName(a, b);
  });
}

const round = (value: number | null) => (value === null ? "" : Math.round(value));

export async function exportDirectory(rows: ReadonlyArray<DirectoryRow>) {
  try {
    const XLSX = await import("xlsx");
    const sheet = [
      ["Trường", "Mã", "Loại hình", "Quận", "Địa chỉ", "Người liên hệ", "Điện thoại", "Lớp", "Học sinh", "Chất lượng", "Đánh giá", "Làm bài (%)", "Đi học (%)", "Cần làm"],
      ...rows.map((row) => [
        row.school.name, row.school.code, schoolTypeMeta[row.school.schoolType]?.shortLabel ?? "", row.school.district, row.school.address, row.school.principal, row.school.contactPhone,
        row.classes, row.students, round(row.quality), QUALITY_META[row.level].label, round(row.did), round(row.attendance), row.todo,
      ]),
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(sheet), "Trường");
    XLSX.writeFile(workbook, "danh-sach-truong.xlsx");
  } catch {
    toast.error("Không xuất được file Excel. Thử lại.");
  }
}
