import type { TeachingPeriodPage, TeachingPeriodRow } from "../../api/timekeeping-teaching-api";
import { hmVi } from "./teaching-model";

export type ColumnKey = "year" | "month" | "day" | "weekday" | "period" | "school" | "from" | "to" | "class" | "level" | "subject" | "content" | "teacher";

export type TotalColumn = {
  key: ColumnKey;
  label: string;
  /** Width in px on the sample sheet. */
  width: number;
  /** Width in the sample's Excel file (characters). */
  excelWidth: number;
  align: "left" | "center";
  value: (row: TeachingPeriodRow) => string | number;
};

const column = (key: ColumnKey, label: string, width: number, excelWidth: number, value: TotalColumn["value"], align: TotalColumn["align"] = "center"): TotalColumn => ({ key, label, width, excelWidth, align, value });
const datePart = (row: TeachingPeriodRow, start: number, end: number) => (row.date ? Number(row.date.slice(start, end)) : "");

/** The 13 columns of the sample sheet, shared by the page and the Excel «Total» sheets. */
export const TOTAL_COLUMNS: readonly TotalColumn[] = [
  column("year", "Năm", 89, 8.9, (r) => datePart(r, 0, 4)),
  column("month", "Tháng", 106, 10.6, (r) => datePart(r, 5, 7)),
  column("day", "Ngày", 91, 9.1, (r) => datePart(r, 8, 10)),
  // ISO 1..7 -> the Vietnamese day number 2..7, Sunday «CN».
  column("weekday", "Thứ", 85, 8.5, (r) => (r.weekday === 7 ? "CN" : r.weekday ? r.weekday + 1 : "")),
  // The period within its morning or afternoon; `periodNo` counts the whole day.
  column("period", "Tiết", 83, 8.3, (r) => r.sessionPeriod ?? ""),
  column("school", "Trường", 179, 17.9, (r) => r.schoolName ?? "", "left"),
  column("from", "Từ", 79, 7.9, (r) => hmVi(r.from)),
  column("to", "Đến", 79, 7.9, (r) => hmVi(r.to)),
  column("class", "Lớp", 83, 8.3, (r) => r.className ?? ""),
  column("level", "Cấp", 80, 8, (r) => r.schoolLevel ?? ""),
  column("subject", "Môn", 102, 10.2, (r) => r.subjectName ?? "", "left"),
  column("content", "Nội dung giảng dạy", 479, 47.9, (r) => r.lessonContent ?? "", "left"),
  column("teacher", "Giáo viên", 223, 22.3, (r) => r.teacherName ?? "", "left"),
];

const BY_KEY = Object.fromEntries(TOTAL_COLUMNS.map((c) => [c.key, c])) as Record<ColumnKey, TotalColumn>;
const textOf = (row: TeachingPeriodRow, key: ColumnKey) => String(BY_KEY[key].value(row));

const collator = new Intl.Collator("vi", { numeric: true });

/** «10A4; 10A6; 10A10», as the sample: the backend sends the classes in text order. */
export const classList = (classNames: string | undefined): string => (classNames ?? "").split(", ").sort(collator.compare).join("; ");
const SORT_KEYS = ["schoolName", "teacherName", "teacherId", "date", "from", "className"] as const;

/** The sample's order: school, teacher (the id keeps same-name teachers apart), then day, time and class. */
export const sortPeriods = (rows: readonly TeachingPeriodRow[]): TeachingPeriodRow[] =>
  [...rows].sort((a, b) => {
    for (const key of SORT_KEYS) {
      const order = collator.compare(a[key] ?? "", b[key] ?? "");
      if (order) return order;
    }
    return 0;
  });

/** Unticked values per column. Storing what is OFF keeps values that show up later (new data) visible. */
export type ColumnFilters = Partial<Record<ColumnKey, ReadonlySet<string>>>;

export const distinctValues = (rows: readonly TeachingPeriodRow[], key: ColumnKey): string[] =>
  [...new Set(rows.map((r) => textOf(r, key)))].sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));

export function filterByColumns(rows: readonly TeachingPeriodRow[], filters: ColumnFilters): readonly TeachingPeriodRow[] {
  const active = Object.entries(filters).filter(([, off]) => off.size > 0) as [ColumnKey, ReadonlySet<string>][];
  return active.length ? rows.filter((row) => active.every(([key, off]) => !off.has(textOf(row, key)))) : rows;
}

export type PeriodScope = { from: string; to: string; teacherId?: string; q?: string };

/** The toolbar filters the export endpoint does not take (it takes year and school). `q` matches what the list endpoint matches. */
export function scopePeriods(rows: readonly TeachingPeriodRow[], { from, to, teacherId, q }: PeriodScope): TeachingPeriodRow[] {
  const needle = q?.trim().toLocaleLowerCase("vi");
  return rows.filter((row) => {
    const date = row.date ?? "";
    if (date < from || date > to) return false;
    if (teacherId && row.teacherId !== teacherId) return false;
    return !needle || [row.className, row.subjectName, row.schoolName, row.teacherName, row.lessonContent].some((v) => v?.toLocaleLowerCase("vi").includes(needle));
  });
}

/** Every row of a paged list, for filtering on the client. */
export async function allPages(fetchPage: (page: number) => Promise<TeachingPeriodPage>): Promise<TeachingPeriodRow[]> {
  const rows: TeachingPeriodRow[] = [];
  for (let page = 0; ; page += 1) {
    const data = await fetchPage(page);
    rows.push(...(data.rows ?? []));
    if (!data.rows?.length || rows.length >= (data.total ?? 0)) return rows;
  }
}
