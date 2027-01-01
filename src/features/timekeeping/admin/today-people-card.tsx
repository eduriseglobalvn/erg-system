import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { useState } from "react";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgDataTableShell, ErgTableToolbar } from "@/components/erg-mui/erg-table";
import { matchesStudentName } from "@/domain/school/student-name-order";
import type { TodayDashboard, TodayPerson } from "../api/timekeeping-types";
import { FilterSearchBar } from "./filter-search-bar";
import type { SchoolOption } from "./school-filter";
import { reminderSummary } from "./punch-reminders";
import { PeopleCards, PeopleTable, type Reminding } from "./today-people-list";
import { usePunchRemind, useReminderNow } from "./use-punch-remind";

const FILTERS = [
  { key: "all", label: "Tất cả", matches: () => true },
  { key: "missing", label: "Chưa chấm", matches: (p: TodayPerson) => p.status === "NOT_PUNCHED" },
  { key: "present", label: "Đã chấm", matches: (p: TodayPerson) => p.status === "PRESENT" },
  { key: "exempt", label: "Không phải chấm", matches: (p: TodayPerson) => p.status !== "NOT_PUNCHED" && p.status !== "PRESENT" },
] as const;
type Filter = (typeof FILTERS)[number]["key"];

type Props = { data: TodayDashboard; schools: readonly SchoolOption[]; /** Reminding only means something today. */ isToday: boolean };

export function TodayPeopleCard({ data, schools, isToday }: Props) {
  const { canRemind, remind, isPending } = usePunchRemind();
  const now = useReminderNow();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [extra, setExtra] = useState(0);
  const phone = useMediaQuery(useTheme().breakpoints.down("md"), { noSsr: true });
  const limit = (phone ? 5 : 50) + extra;
  const step = phone ? 20 : 50;
  if (!data.people) return null;
  const people = data.people;
  const matches = FILTERS.find((f) => f.key === filter)!.matches;
  const visible = people.filter((p) => matches(p) && matchesStudentName(p.name, search));
  const shown = visible.slice(0, limit);
  const place = (p: TodayPerson) => data.bySite?.find((s) => s.schoolId === p.schoolId)?.name
    || schools.find((s) => s.id === p.schoolId)?.name || "—";
  const reminding: Reminding = {
    summary: (p) => (isToday && p.status === "NOT_PUNCHED" ? reminderSummary(data.reminders, p.userId ?? "", now) : null),
    can: (p) => canRemind && isToday && p.status === "NOT_PUNCHED" && Boolean(p.canRemind && p.userId),
    pending: (p) => isPending(p.userId),
    send: (p) => remind(p.userId as string, p.name),
  };
  return <ErgDataTableShell toolbar={<>
    <ErgTableToolbar title="Danh sách chấm công" />
    <FilterSearchBar
      filter={filter}
      filters={FILTERS}
      label="Lọc danh sách chấm công"
      onFilter={(value) => { setFilter(value); setExtra(0); }}
      onSearch={(value) => { setSearch(value); setExtra(0); }}
      rows={people}
      search={search}
    />
  </>}>
    {visible.length === 0
      ? <Typography sx={{ p: 2 }}>Không có nhân sự phù hợp.</Typography>
      : phone ? <PeopleCards people={shown} place={place} reminding={reminding} /> : <PeopleTable people={shown} place={place} reminding={reminding} />}
    {visible.length > limit && (
      <ErgButton variant="text" onClick={() => setExtra(extra + step)} sx={{ minHeight: 44, m: 2 }}>
        Xem thêm {Math.min(step, visible.length - limit)} người
      </ErgButton>
    )}
  </ErgDataTableShell>;
}
