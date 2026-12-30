import type { SchoolPunchRow } from "../api/timekeeping-types";

const punched = (state: SchoolPunchRow["inState"]) => state === "ON_TIME" || state === "LATE";
const missing = (row: SchoolPunchRow) => row.inState === "MISSING" || row.outState === "MISSING";

export const FILTERS = [
  { key: "all", label: "Tất cả", matches: () => true },
  { key: "done", label: "Đủ", matches: (row: SchoolPunchRow) => punched(row.inState) && row.outState === "DONE" },
  { key: "missing", label: "Thiếu", matches: missing },
  { key: "late", label: "Trễ", matches: (row: SchoolPunchRow) => row.inState === "LATE" },
] as const;
export type Filter = (typeof FILTERS)[number]["key"];

type Chip = { label: string; tone: "success" | "warning" | "info" | "neutral" };

/** The server's two states as the words an admin reads. A punch it does not require has no state and says nothing. */
export function resultChips(row: SchoolPunchRow): Chip[] {
  if (row.onLeave) return [{ label: "Nghỉ có phép", tone: "info" }];
  const chips: Chip[] = [];
  if (row.inState === "LATE") chips.push({ label: `Trễ ${row.lateMinutes ?? 0} phút`, tone: "warning" });
  if (row.inState === "MISSING") chips.push({ label: row.outState === "MISSING" ? "Thiếu vào và ra" : "Thiếu vào", tone: "warning" });
  else if (row.outState === "MISSING") chips.push({ label: "Thiếu ra", tone: "warning" });
  if (chips.length) return chips;
  if (row.inState === "ON_TIME" && row.outState === "DONE") return [{ label: "Đủ", tone: "success" }];
  if (punched(row.inState)) return [{ label: row.outState === "PENDING" ? "Đã vào, chưa ra" : "Đã vào, chờ giờ ra", tone: "info" }];
  if (row.inState === "PENDING" || row.outState === "PENDING") return [{ label: "Đang chờ", tone: "neutral" }];
  if (row.inState === "NOT_OPEN" || row.outState === "NOT_OPEN") return [{ label: "Chưa tới giờ", tone: "neutral" }];
  return [];
}
