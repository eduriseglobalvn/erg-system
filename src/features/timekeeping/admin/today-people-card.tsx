import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { useState } from "react";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { ErgDataTableShell, ErgTable, ErgTableToolbar } from "@/components/erg-mui/erg-table";
import { ergChipTabsSx, ErgTabCount } from "@/components/erg-mui/erg-tabs";
import { formatTimeVi } from "@/domain/formatters/format-date";
import { foldSearchText } from "@/domain/formatters/search-text";
import type { TodayDashboard, TodayPerson } from "../api/timekeeping-types";
import { PunchCard } from "../components/punch/punch-card";
import type { SchoolOption } from "./school-filter";

const status: Record<NonNullable<TodayPerson["status"]>, { label: string; tone: "warning" | "success" | "info" }> = {
  NOT_PUNCHED: { label: "Chưa chấm", tone: "warning" }, PRESENT: { label: "Đã chấm", tone: "success" },
  LEAVE: { label: "Nghỉ có phép", tone: "info" }, BUSINESS: { label: "Công tác", tone: "info" },
  OFF: { label: "Không có ca", tone: "info" },
};
type Filter = "all" | "missing" | "present" | "exempt";
function matches(p: TodayPerson, f: Filter) {
  if (f === "all") return true;
  if (f === "missing") return p.status === "NOT_PUNCHED";
  if (f === "present") return p.status === "PRESENT";
  return p.status !== "NOT_PUNCHED" && p.status !== "PRESENT";
}
const time = (value?: string | null) => value ? formatTimeVi(value) : "—";
const chip = (p: TodayPerson) => p.status ? <ErgStatusChip {...status[p.status]} /> : "—";
type Rows = { people: readonly TodayPerson[]; place: (p: TodayPerson) => string };

function PeopleCards({ people, place }: Rows) {
  return <Box sx={{ display: "grid", gap: 1, p: 2 }}>
    {people.map((p, i) => <PunchCard key={p.userId ?? i} sx={{ display: "grid", gap: 1, overflowWrap: "anywhere" }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 1 }}>
        <Typography variant="subtitle2">{p.name || "—"}</Typography>{chip(p)}
      </Box>
      <Typography variant="body2">{place(p)}</Typography>
      <Typography variant="body2">
        Giờ vào: {time(p.firstIn)} · Giờ ra: {time(p.lastOut)}
        {(p.lateMinutes ?? 0) > 0 ? ` · Đi muộn: ${p.lateMinutes} phút` : ""}
      </Typography>
    </PunchCard>)}
  </Box>;
}
function PeopleTable({ people, place }: Rows) {
  return <ErgTable aria-label="Danh sách chấm công" sx={{ "& .MuiTableCell-root:nth-of-type(n+4)": { whiteSpace: "nowrap" } }}>
    <TableHead><TableRow>
      {["Nhân sự", "Cơ sở", "Trạng thái", "Giờ vào", "Giờ ra", "Đi muộn"].map((h) => <TableCell key={h}>{h}</TableCell>)}
    </TableRow></TableHead>
    <TableBody>{people.map((p, i) => <TableRow key={p.userId ?? i}>
      <TableCell>{p.name || "—"}</TableCell><TableCell>{place(p)}</TableCell><TableCell>{chip(p)}</TableCell>
      <TableCell>{time(p.firstIn)}</TableCell><TableCell>{time(p.lastOut)}</TableCell>
      <TableCell>{(p.lateMinutes ?? 0) > 0 ? `${p.lateMinutes} phút` : "—"}</TableCell>
    </TableRow>)}</TableBody>
  </ErgTable>;
}
export function TodayPeopleCard({ data, schools }: { data: TodayDashboard; schools: readonly SchoolOption[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [extra, setExtra] = useState(0);
  const phone = useMediaQuery(useTheme().breakpoints.down("md"), { noSsr: true });
  const limit = (phone ? 5 : 50) + extra;
  const step = phone ? 20 : 50;
  if (!data.people) return null;
  const people = data.people;
  const visible = people.filter((p) => matches(p, filter) && foldSearchText(p.name ?? "").includes(foldSearchText(search)));
  const filters: [Filter, string][] = [
    ["all", "Tất cả"], ["missing", "Chưa chấm"], ["present", "Đã chấm"], ["exempt", "Không phải chấm"],
  ];
  const place = (p: TodayPerson) => data.bySite?.find((s) => s.schoolId === p.schoolId)?.name
    || schools.find((s) => s.id === p.schoolId)?.name || "—";
  return <ErgDataTableShell toolbar={<>
    <ErgTableToolbar title="Danh sách chấm công" />
    <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, p: 2, minWidth: 0 }}>
      <Tabs
        aria-label="Lọc danh sách chấm công"
        onChange={(_, value: Filter) => { setFilter(value); setExtra(0); }}
        sx={{
          ...ergChipTabsSx,
          maxWidth: "100%",
          width: { xs: "100%", md: "auto" },
          minWidth: 0,
          "& .MuiTabs-flexContainer, & .MuiTabs-list": { gap: 1, flexWrap: "wrap" },
          "& .MuiTab-root": { ...ergChipTabsSx["& .MuiTab-root"], height: 44, minHeight: 44, px: { xs: 1, md: 1.75 }, flexBasis: { xs: "calc(50% - 4px)", md: "auto" } },
        }}
        value={filter}
      >
        {filters.map(([key, label]) => {
          const count = people.filter((p) => matches(p, key)).length;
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
    {visible.length === 0 && <Typography sx={{ p: 2 }}>Không có nhân sự phù hợp.</Typography>}
    {visible.length > 0 && phone && <PeopleCards people={visible.slice(0, limit)} place={place} />}
    {visible.length > 0 && !phone && <PeopleTable people={visible.slice(0, limit)} place={place} />}
    {visible.length > limit && (
      <Button variant="text" onClick={() => setExtra(extra + step)} sx={{ minHeight: 44, m: 2 }}>
        Xem thêm {Math.min(step, visible.length - limit)} người
      </Button>
    )}
  </ErgDataTableShell>;
}
