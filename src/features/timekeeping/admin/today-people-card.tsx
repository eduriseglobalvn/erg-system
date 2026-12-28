import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { useState } from "react";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgDataTableShell, ErgTable, ErgTableToolbar } from "@/components/erg-mui/erg-table";
import { formatTimeVi } from "@/domain/formatters/format-date";
import { foldSearchText } from "@/domain/formatters/search-text";
import type { TodayDashboard, TodayPerson } from "../api/timekeeping-types";
import { PunchCard } from "../components/punch/punch-card";
import type { SchoolOption } from "./school-filter";

const status: Record<TodayPerson["status"], { label: string; tone: "warning" | "success" | "info" }> = {
  NOT_PUNCHED: { label: "Chưa chấm", tone: "warning" }, PRESENT: { label: "Đã chấm", tone: "success" },
  LEAVE: { label: "Nghỉ có phép", tone: "info" }, BUSINESS: { label: "Công tác", tone: "info" }, OFF: { label: "Không có ca", tone: "info" },
};
const groups = ["NOT_PUNCHED", "PRESENT", "BUSINESS", "LEAVE", "OFF"] as const;
type Filter = "all" | "missing" | "present" | "exempt";
const matches = (person: TodayPerson, filter: Filter) => filter === "all" || (filter === "missing" ? person.status === "NOT_PUNCHED" : filter === "present" ? person.status === "PRESENT" : !["NOT_PUNCHED", "PRESENT"].includes(person.status));

export function TodayPeopleCard({ data, schools }: { data: TodayDashboard; schools: readonly SchoolOption[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const phone = useMediaQuery(useTheme().breakpoints.down("sm"), { noSsr: true });
  if (!data.people) return null;
  const people = data.people;
  const visible = [...people].sort((a, b) => groups.indexOf(a.status) - groups.indexOf(b.status)).filter((p) => matches(p, filter) && foldSearchText(p.name).includes(foldSearchText(search)));
  const filters: [Filter, string][] = [["all", "Tất cả"], ["missing", "Chưa chấm"], ["present", "Đã chấm"], ["exempt", "Không phải chấm"]];
  const place = (p: TodayPerson) => schools.find((s) => s.id === p.schoolId)?.name || "—";
  const time = (value: string | null) => value ? formatTimeVi(value) : "—";
  const chip = (p: TodayPerson) => <ErgStatusChip {...status[p.status]} />;
  return <ErgDataTableShell toolbar={<><ErgTableToolbar title="Danh sách chấm công" /><Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, p: 2 }}>
    {filters.map(([key, label]) => <Button aria-pressed={filter === key} key={key} onClick={() => setFilter(key)} sx={{ minHeight: 44 }} variant={filter === key ? "contained" : "outlined"}>{label} ({people.filter((p) => matches(p, key)).length})</Button>)}
    <TextField label="Tìm nhân sự" onChange={(event) => setSearch(event.target.value)} size="small" sx={{ minWidth: 0, width: { xs: "100%", sm: 220 } }} value={search} />
  </Box></>}>
    {visible.length === 0 ? <Typography sx={{ p: 2 }}>Không có nhân sự phù hợp.</Typography> : phone ? <Box sx={{ display: "grid", gap: 1, p: 2 }}>
      {visible.map((p) => <PunchCard key={p.userId} sx={{ display: "grid", gap: 1, overflowWrap: "anywhere" }}><Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 1 }}><Typography variant="subtitle2">{p.name}</Typography>{chip(p)}</Box><Typography variant="body2">{place(p)}</Typography><Typography variant="body2">Giờ vào: {time(p.firstIn)} · Giờ ra: {time(p.lastOut)} · Đi muộn: {p.lateMinutes} phút</Typography></PunchCard>)}
    </Box> : <ErgTable aria-label="Danh sách chấm công"><TableHead><TableRow>{["Nhân sự", "Cơ sở", "Trạng thái", "Giờ vào", "Giờ ra", "Đi muộn"].map((h) => <TableCell key={h}>{h}</TableCell>)}</TableRow></TableHead><TableBody>{visible.map((p) => <TableRow key={p.userId}><TableCell>{p.name}</TableCell><TableCell>{place(p)}</TableCell><TableCell>{chip(p)}</TableCell><TableCell>{time(p.firstIn)}</TableCell><TableCell>{time(p.lastOut)}</TableCell><TableCell>{p.lateMinutes} phút</TableCell></TableRow>)}</TableBody></ErgTable>}
  </ErgDataTableShell>;
}
