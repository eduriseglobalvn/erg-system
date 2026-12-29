import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgTable } from "@/components/erg-mui/erg-table";
import { formatTimeVi } from "@/domain/formatters/format-date";
import type { TodayPerson } from "../api/timekeeping-types";
import { PunchCard } from "../components/punch/punch-card";

const status: Record<NonNullable<TodayPerson["status"]>, { label: string; tone: "warning" | "success" | "info" }> = {
  NOT_PUNCHED: { label: "Chưa chấm", tone: "warning" }, PRESENT: { label: "Đã chấm", tone: "success" },
  LEAVE: { label: "Nghỉ có phép", tone: "info" }, BUSINESS: { label: "Công tác", tone: "info" },
  OFF: { label: "Không có ca", tone: "info" },
};
const time = (value?: string | null) => value ? formatTimeVi(value) : "—";
const late = (p: TodayPerson) => (p.lateMinutes ?? 0) > 0;
const chip = (p: TodayPerson) => p.status ? <ErgStatusChip {...status[p.status]} /> : "—";
type Rows = { people: readonly TodayPerson[]; place: (p: TodayPerson) => string };

export function PeopleCards({ people, place }: Rows) {
  return <Box sx={{ display: "grid", gap: 1, p: 2 }}>
    {people.map((p, i) => <PunchCard key={p.userId ?? i} sx={{ display: "grid", gap: 1, overflowWrap: "anywhere" }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 1 }}>
        <Typography variant="subtitle2">{p.name || "—"}</Typography>{chip(p)}
      </Box>
      <Typography variant="body2">{place(p)}</Typography>
      <Typography variant="body2">
        Giờ vào: {time(p.firstIn)} · Giờ ra: {time(p.lastOut)}
        {late(p) ? ` · Đi muộn: ${p.lateMinutes} phút` : ""}
      </Typography>
    </PunchCard>)}
  </Box>;
}

export function PeopleTable({ people, place }: Rows) {
  return <ErgTable aria-label="Danh sách chấm công" sx={{ "& .MuiTableCell-root:nth-of-type(n+4)": { whiteSpace: "nowrap" } }}>
    <TableHead><TableRow>
      {["Nhân sự", "Cơ sở", "Trạng thái", "Giờ vào", "Giờ ra", "Đi muộn"].map((h) => <TableCell key={h}>{h}</TableCell>)}
    </TableRow></TableHead>
    <TableBody>{people.map((p, i) => <TableRow key={p.userId ?? i}>
      <TableCell>{p.name || "—"}</TableCell><TableCell>{place(p)}</TableCell><TableCell>{chip(p)}</TableCell>
      <TableCell>{time(p.firstIn)}</TableCell><TableCell>{time(p.lastOut)}</TableCell>
      <TableCell>{late(p) ? `${p.lateMinutes} phút` : "—"}</TableCell>
    </TableRow>)}</TableBody>
  </ErgTable>;
}
