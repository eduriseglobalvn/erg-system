import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { useState } from "react";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { ErgDataTableShell, ErgTableToolbar } from "@/components/erg-mui/erg-table";
import { ergChipTabsSx, ErgTabCount } from "@/components/erg-mui/erg-tabs";
import { matchesStudentName } from "@/domain/school/student-name-order";
import type { TodayDashboard, TodayPerson } from "../api/timekeeping-types";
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

/** Chips that wrap instead of scrolling: two per row below `md`. */
export const filterTabsSx = {
  ...ergChipTabsSx,
  maxWidth: "100%",
  width: { xs: "100%", md: "auto" },
  minWidth: 0,
  "& .MuiTabs-flexContainer, & .MuiTabs-list": { gap: 1, flexWrap: "wrap" },
  "& .MuiTab-root": { ...ergChipTabsSx["& .MuiTab-root"], height: 44, minHeight: 44, px: { xs: 1, md: 1.75 }, flexBasis: { xs: "calc(50% - 4px)", md: "auto" } },
} as const;

type Props = { data: TodayDashboard; schools: readonly SchoolOption[]; /** Reminding only means something today. */ isToday: boolean };

export function TodayPeopleCard({ data, schools, isToday }: Props) {
  const { remind, isPending } = usePunchRemind();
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
    can: (p) => isToday && p.status === "NOT_PUNCHED" && Boolean(p.canRemind && p.userId),
    pending: (p) => isPending(p.userId),
    send: (p) => remind(p.userId as string, p.name),
  };
  return <ErgDataTableShell toolbar={<>
    <ErgTableToolbar title="Danh sách chấm công" />
    <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, p: 2, minWidth: 0 }}>
      <Tabs
        aria-label="Lọc danh sách chấm công"
        onChange={(_, value: Filter) => { setFilter(value); setExtra(0); }}
        sx={filterTabsSx}
        value={filter}
      >
        {FILTERS.map(({ key, label, matches }) => {
          const count = people.filter(matches).length;
          return <Tab
            aria-label={`${label} ${count}`}
            icon={count ? <ErgTabCount count={count} /> : undefined}
            iconPosition="end"
            key={key}
            label={count ? label : `${label} (0)`}
            value={key}
          />;
        })}
      </Tabs>
      <ErgSearchField
        onChange={(event) => { setSearch(event.target.value); setExtra(0); }}
        placeholder="Tìm nhân sự"
        slotProps={{ htmlInput: { "aria-label": "Tìm nhân sự" } }}
        sx={{ flexShrink: 0, ml: { md: "auto" }, width: { xs: "100%", md: 220 }, "& .MuiInputBase-root": { minHeight: 44 } }}
        value={search}
      />
    </Box>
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
