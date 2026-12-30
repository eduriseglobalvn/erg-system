import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgErrorState, ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { ErgDataTableShell, ErgTable, ErgTableToolbar } from "@/components/erg-mui/erg-table";
import { ergChipTabsSx, ErgTabCount } from "@/components/erg-mui/erg-tabs";
import { matchesStudentName } from "@/domain/school/student-name-order";
import { ApiClientError } from "@/lib/api-client/errors";
import { useSchoolPunchRows } from "../api/school-punch-query";
import { PunchCard } from "../components/punch/punch-card";
import { hhmm } from "../components/punch/punch-format";
import { FILTERS, resultChips, type Filter } from "./school-punch-rows";

const time = (value?: string | null) => hhmm(value) || "—";

function Chips({ chips }: { chips: ReturnType<typeof resultChips> }) {
  if (chips.length === 0) return "—";
  return <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>{chips.map((chip) => <ErgStatusChip key={chip.label} {...chip} />)}</Box>;
}

/** Who has punched at their school on this day (#584). Not there when nobody is assigned or the server has no API. */
export function SchoolPunchTodayCard({ date, isToday, schoolId }: { date: string; isToday: boolean; schoolId: string }) {
  const { data, error, isError, isLoading, refetch } = useSchoolPunchRows(date, schoolId, isToday);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const phone = useMediaQuery(useTheme().breakpoints.down("md"), { noSsr: true });

  if (isError && error instanceof ApiClientError && error.status === 404) return null;
  if (isError && !data) {
    return <ErgErrorState action={<ErgButton onClick={() => void refetch()} variant="outlined">Tải lại</ErgButton>} description="Không tải được dữ liệu chấm tại trường." title="Có lỗi xảy ra" />;
  }
  // Nothing while it loads: most companies have nobody assigned, and a skeleton would only flash.
  if (isLoading) return null;
  const rows = data?.rows ?? [];
  if (rows.length === 0) return null;

  const matches = FILTERS.find((f) => f.key === filter)!.matches;
  const shown = rows.filter((row) => matches(row) && matchesStudentName(row.name, search));
  const period = (row: (typeof rows)[number]) => `${hhmm(row.periodStart)}–${hhmm(row.periodEnd)}`;

  return (
    <ErgDataTableShell toolbar={<>
      <ErgTableToolbar title="Chấm tại trường" />
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, minWidth: 0, p: 2 }}>
        <Tabs
          aria-label="Lọc chấm tại trường"
          onChange={(_, value: Filter) => setFilter(value)}
          sx={{ ...ergChipTabsSx, maxWidth: "100%", "& .MuiTabs-flexContainer, & .MuiTabs-list": { flexWrap: "wrap", gap: 1 } }}
          value={filter}
        >
          {FILTERS.map(({ key, label, matches }) => {
            const count = rows.filter(matches).length;
            return <Tab aria-label={`${label} ${count}`} icon={count ? <ErgTabCount count={count} /> : undefined} iconPosition="end" key={key} label={count ? label : `${label} (0)`} sx={{ minHeight: 44 }} value={key} />;
          })}
        </Tabs>
        <ErgSearchField
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Tìm nhân sự"
          slotProps={{ htmlInput: { "aria-label": "Tìm nhân sự" } }}
          sx={{ flexShrink: 0, ml: { md: "auto" }, width: { xs: "100%", md: 220 } }}
          value={search}
        />
      </Box>
    </>}>
      {shown.length === 0 ? (
        <Typography sx={{ p: 2 }}>Không có nhân sự phù hợp.</Typography>
      ) : phone ? (
        <Box sx={{ display: "grid", gap: 1, p: 2 }}>
          {shown.map((row) => (
            <PunchCard key={`${row.userId}:${row.schoolId}`} sx={{ display: "grid", gap: 1, overflowWrap: "anywhere" }}>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between" }}>
                <Typography variant="subtitle2">{row.name || "—"}</Typography>
                <Chips chips={resultChips(row)} />
              </Box>
              <Typography variant="body2">{`${row.schoolName ?? "—"} · ${period(row)}`}</Typography>
              <Typography variant="body2">{`Vào ${time(row.inAt)} · Ra ${time(row.outAt)}`}</Typography>
            </PunchCard>
          ))}
        </Box>
      ) : (
        <ErgTable aria-label="Chấm tại trường">
          <TableHead><TableRow>{["Nhân sự", "Cơ sở", "Tiết", "Vào", "Ra", "Kết quả"].map((h) => <TableCell key={h}>{h}</TableCell>)}</TableRow></TableHead>
          <TableBody>
            {shown.map((row) => (
              <TableRow key={`${row.userId}:${row.schoolId}`}>
                <TableCell>{row.name || "—"}</TableCell>
                <TableCell>{row.schoolName ?? "—"}</TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>{period(row)}</TableCell>
                <TableCell>{time(row.inAt)}</TableCell>
                <TableCell>{time(row.outAt)}</TableCell>
                <TableCell><Chips chips={resultChips(row)} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </ErgTable>
      )}
    </ErgDataTableShell>
  );
}
