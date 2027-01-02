import Box from "@mui/material/Box";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import visuallyHidden from "@mui/utils/visuallyHidden";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgTable } from "@/components/erg-mui/erg-table";
import { formatTimeVi } from "@/domain/formatters/format-date";
import type { TodayPerson } from "../api/timekeeping-types";
import { PunchCard } from "../components/punch/punch-card";
import { periodNoteLabel } from "./punch-reminders";
import { RemindButton } from "./remind-button";

const status: Record<NonNullable<TodayPerson["status"]>, { label: string; tone: "warning" | "success" | "info" }> = {
  NOT_PUNCHED: { label: "Chưa chấm", tone: "warning" }, PRESENT: { label: "Đã chấm", tone: "success" },
  LEAVE: { label: "Nghỉ có phép", tone: "info" }, BUSINESS: { label: "Công tác", tone: "info" },
  OFF: { label: "Không có ca", tone: "info" },
};
const time = (value?: string | null) => value ? formatTimeVi(value) : "—";
const late = (p: TodayPerson) => (p.lateMinutes ?? 0) > 0;
const lateText = (p: TodayPerson) => `${p.lateMinutes} phút${p.lateApproved ? ", đã duyệt" : ""}`;
const chip = (p: TodayPerson) => p.status ? <ErgStatusChip {...status[p.status]} /> : "—";
export type Reminding = {
  summary: (p: TodayPerson) => string | null;
  can: (p: TodayPerson) => boolean;
  pending: (p: TodayPerson) => boolean;
  send: (p: TodayPerson) => void;
};
type Rows = { people: readonly TodayPerson[]; place: (p: TodayPerson) => string; reminding: Reminding };

/** Under the name of someone not punched in: today's lessons, then the reminders already sent. */
function Notes({ person, reminding }: { person: TodayPerson; reminding: Reminding }) {
  if (person.status !== "NOT_PUNCHED") return null;
  const note = periodNoteLabel(person.periodNote);
  const reminded = reminding.summary(person);
  return <>
    <Typography color="text.secondary" component="div" variant="caption">{note ? `${note} · chưa chấm công` : "Chưa chấm công"}</Typography>
    {reminded ? <Typography color="text.secondary" component="div" variant="caption">{reminded}</Typography> : null}
  </>;
}

function Remind({ person, reminding, ...props }: { person: TodayPerson; reminding: Reminding; variant?: "outlined"; sx?: object }) {
  if (!reminding.can(person)) return null;
  return <RemindButton disabled={reminding.pending(person)} name={person.name} onClick={() => reminding.send(person)} reminded={Boolean(reminding.summary(person))} {...props} />;
}

export function PeopleCards({ people, place, reminding }: Rows) {
  return <Box sx={{ display: "grid", gap: 1, p: 2 }}>
    {people.map((p, i) => <PunchCard key={p.userId ?? i} sx={{ display: "grid", gap: 1, overflowWrap: "anywhere" }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 1 }}>
        <Typography variant="subtitle2">{p.name || "—"}</Typography>{chip(p)}
      </Box>
      <Typography variant="body2">{place(p)}</Typography>
      <Box><Notes person={p} reminding={reminding} /></Box>
      <Typography variant="body2">
        Giờ vào: {time(p.firstIn)} · Giờ ra: {time(p.lastOut)}
        {late(p) ? ` · Đi muộn: ${lateText(p)}` : ""}
      </Typography>
      <Remind person={p} reminding={reminding} sx={{ minHeight: 44 }} variant="outlined" />
    </PunchCard>)}
  </Box>;
}

export function PeopleTable({ people, place, reminding }: Rows) {
  const actions = people.some(reminding.can);
  return <ErgTable aria-label="Danh sách chấm công" sx={{ "& .MuiTableCell-root:nth-of-type(n+4)": { whiteSpace: "nowrap" } }}>
    <TableHead><TableRow>
      {["Nhân sự", "Cơ sở", "Trạng thái", "Giờ vào", "Giờ ra", "Đi muộn"].map((h) => <TableCell key={h}>{h}</TableCell>)}
      {actions ? <TableCell><Box component="span" sx={visuallyHidden}>Nhắc</Box></TableCell> : null}
    </TableRow></TableHead>
    <TableBody>{people.map((p, i) => <TableRow key={p.userId ?? i}>
      <TableCell>{p.name || "—"}<Notes person={p} reminding={reminding} /></TableCell><TableCell>{place(p)}</TableCell><TableCell>{chip(p)}</TableCell>
      <TableCell>{time(p.firstIn)}</TableCell><TableCell>{time(p.lastOut)}</TableCell>
      <TableCell>{late(p) ? lateText(p) : "—"}</TableCell>
      {actions ? <TableCell align="right"><Remind person={p} reminding={reminding} /></TableCell> : null}
    </TableRow>)}</TableBody>
  </ErgTable>;
}
