import { useState } from "react";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { getCoreRowModel, useReactTable, type ColumnDef } from "@tanstack/react-table";

import { ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { ErgDataTableShell, ErgTable } from "@/components/erg-mui/erg-table";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import type { TimesheetAll, TimesheetAllRow, TimesheetSchool, TimesheetSchoolPart } from "../api/timekeeping-types";
import { unitsVi } from "../components/my-timesheet/timesheet-summary";
import { workHeader } from "./export-timesheet";

type Stage = NonNullable<TimesheetSchool["stage"]>;

/** Stage of a school's period in words; "Chờ chốt" = the month is over and under review, not locked yet. */
const STAGE_CHIP: Record<Stage, { label: string; tone: "info" | "warning" | "success" }> = {
  COLLECT: { label: "Đang mở", tone: "info" },
  REVIEW: { label: "Chờ chốt", tone: "warning" },
  LOCKED: { label: "Đã khoá", tone: "success" },
};

const READ_ONLY_NOTE = "Chế độ xem gộp, chỉ đọc. Chốt kỳ thực hiện ở từng cơ sở.";

type TotalKey = "work" | "late" | "leave" | "kpKc" | "periods" | "assistantPeriods" | "deductMinutes";
const ALL_TOTALS: Array<{ id: TotalKey; header: string; hint?: string }> = [
  { id: "work", header: "Công" },
  { id: "late", header: "Muộn" },
  { id: "leave", header: "Phép" },
  { id: "kpKc", header: "KP/KC" },
  { id: "periods", header: "Tiết dạy", hint: "Tiết giáo viên chính cả tháng ở mọi cơ sở, bằng bảng tháng của Công tiết dạy." },
  { id: "assistantPeriods", header: "Trợ giảng", hint: "Tiết trợ giảng cả tháng ở mọi cơ sở, bằng bảng tháng của Công tiết dạy." },
  { id: "deductMinutes", header: "Phút trừ" },
];

const NAME_WIDTH = 220;
const SCHOOL_WIDTH = 260;
const TOTAL_WIDTH = 76;
const stickyName = { bgcolor: "background.paper", borderRight: `1px solid ${t.color.border}`, left: 0, maxWidth: NAME_WIDTH, minWidth: NAME_WIDTH, position: "sticky", width: NAME_WIDTH } as const;
const number = { fontVariantNumeric: "tabular-nums", px: 1, textAlign: "right" } as const;

/** One small card per school: stage in words, head count; a click opens that school's own sheet. */
function SchoolStageStrip({ onOpenSchool, schools }: { schools: readonly TimesheetSchool[]; onOpenSchool: (schoolId: string) => void }) {
  return (
    <Box aria-label="Trạng thái kỳ theo cơ sở" component="ul" sx={{ display: "flex", gap: 1.5, listStyle: "none", m: 0, overflowX: "auto", p: 0, pb: 0.5 }}>
      {schools.map((school) => {
        const stage = STAGE_CHIP[school.stage ?? "COLLECT"];
        return (
          <Box component="li" key={school.schoolId} sx={{ flex: "0 0 auto" }}>
            <ButtonBase
              aria-label={`${school.name}: ${stage.label}, ${school.people ?? 0} nhân sự. Mở bảng công cơ sở này`}
              onClick={() => onOpenSchool(school.schoolId ?? "")}
              sx={{ alignItems: "flex-start", bgcolor: "background.paper", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, display: "grid", gap: 0.75, justifyContent: "flex-start", maxWidth: 260, minWidth: 190, p: 1.5, textAlign: "left", "&:hover": { borderColor: "primary.main" } }}
            >
              <Typography noWrap sx={{ maxWidth: "100%" }} variant="subtitle2">{school.name}</Typography>
              <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
                <ErgStatusChip label={stage.label} tone={stage.tone} />
                <Typography color="text.secondary" variant="caption">{school.people ?? 0} nhân sự</Typography>
              </Box>
            </ButtonBase>
          </Box>
        );
      })}
    </Box>
  );
}

type TimesheetAllViewProps = {
  data: TimesheetAll;
  onOpenSchool: (schoolId: string) => void;
};

/**
 * A02 merged over every school, read only: stage cards on top, one row per person with totals, school chips for people of
 * several schools and an expandable split by school. No lock, reopen or cell action lives here.
 */
export function TimesheetAllView({ data, onOpenSchool }: TimesheetAllViewProps) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(50);
  const schools = data.schools ?? [];
  const schoolOf = new Map(schools.map((school) => [school.schoolId, school]));
  const rows = data.rows ?? [];
  const first = Math.min(page, Math.max(0, Math.ceil(rows.length / size) - 1));
  const columns: ColumnDef<TimesheetAllRow>[] = [{ id: "name", header: "Nhân sự" }, { id: "schools", header: "Cơ sở" }, ...ALL_TOTALS.map(({ header, id }) => ({ id, header }))];
  // `data` is a new slice every render: the automatic page reset would set state and re-render forever.
  const table = useReactTable({ autoResetPageIndex: false, columns, data: rows.slice(first * size, first * size + size), getCoreRowModel: getCoreRowModel(), getRowId: (row) => row.userId ?? "" });
  const toggle = (userId: string) => setOpen((current) => {
    const next = new Set(current);
    if (!next.delete(userId)) next.add(userId);
    return next;
  });
  const totals = (source: TimesheetAllRow | TimesheetSchoolPart) => ALL_TOTALS.map(({ id }) => <TableCell key={id} sx={number}>{unitsVi(source[id])}</TableCell>);

  return (
    <>
      <SchoolStageStrip onOpenSchool={onOpenSchool} schools={schools} />
      <Typography color="text.secondary" role="note" sx={{ alignItems: "center", display: "flex", gap: 0.75 }} variant="body2">
        <InfoOutlinedIcon fontSize="small" />
        {READ_ONLY_NOTE}
      </Typography>
      <ErgDataTableShell
        footer={
          <TablePagination
            component="div"
            count={rows.length}
            labelDisplayedRows={({ count, from, to }) => `${from}–${to} / ${count}`}
            labelRowsPerPage="Số dòng"
            onPageChange={(_, next) => setPage(next)}
            onRowsPerPageChange={(event) => { setSize(Number(event.target.value)); setPage(0); }}
            page={first}
            rowsPerPage={size}
            rowsPerPageOptions={[25, 50, 100]}
          />
        }
        scrollLabel="Bảng công gộp mọi cơ sở, cuộn ngang bằng phím mũi tên"
        sx={{ "& .MuiTableContainer-root": { maxHeight: "calc(100vh - 380px)", minHeight: 320 } }}
      >
        <ErgTable aria-label={`Bảng công gộp tháng ${data.period ?? ""}`} stickyHeader sx={{ tableLayout: "fixed", minWidth: NAME_WIDTH + SCHOOL_WIDTH + ALL_TOTALS.length * TOTAL_WIDTH, width: "100%" }}>
          <TableHead>
            <TableRow>
              {table.getFlatHeaders().map((header) => {
                const total = ALL_TOTALS.find((item) => item.id === header.column.id);
                return (
                  <TableCell key={header.id} sx={header.column.id === "name" ? { ...stickyName, zIndex: 4 } : total ? { ...number, width: TOTAL_WIDTH } : { width: SCHOOL_WIDTH }} title={total?.hint}>
                    {header.column.id === "work" ? workHeader(...schools.map((school) => school.standardUnits)) : String(header.column.columnDef.header)}
                  </TableCell>
                );
              })}
            </TableRow>
          </TableHead>
          <TableBody>
            {table.getRowModel().rows.map(({ id, original: row }) => {
              const parts = row.schools ?? [];
              const many = parts.length > 1;
              const expanded = many && open.has(id);
              return [
                <TableRow hover key={id}>
                  <TableCell component="th" scope="row" sx={{ ...stickyName, pl: 0.5, zIndex: 1 }}>
                    <Box sx={{ alignItems: "center", display: "flex", gap: 0.5 }}>
                      {many ? (
                        <ErgIconButton aria-expanded={expanded} label={`${expanded ? "Thu gọn" : "Xem theo cơ sở"}: ${row.name ?? ""}`} onClick={() => toggle(id)} size="small">
                          <ExpandMoreIcon fontSize="small" sx={{ transform: expanded ? "rotate(180deg)" : undefined, transition: `transform ${t.motion.duration.fast}ms` }} />
                        </ErgIconButton>
                      ) : <Box sx={{ width: 30 }} />}
                      <Typography noWrap title={row.name} variant="body2">{row.name}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    {many ? (
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                        {parts.map((part) => <ErgStatusChip dot={false} key={part.schoolId} label={schoolOf.get(part.schoolId)?.name ?? part.schoolId} tone="info" />)}
                      </Box>
                    ) : (
                      <Typography color="text.secondary" noWrap variant="body2">{schoolOf.get(parts[0]?.schoolId)?.name ?? parts[0]?.schoolId ?? "—"}</Typography>
                    )}
                  </TableCell>
                  {totals(row)}
                </TableRow>,
                ...(expanded ? parts : []).map((part) => {
                  const school = schoolOf.get(part.schoolId);
                  const stage = STAGE_CHIP[school?.stage ?? "COLLECT"];
                  return (
                    <TableRow key={`${id}:${part.schoolId}`} sx={{ "& > td, & > th": { bgcolor: t.color.surfaceSubtle } }}>
                      <TableCell sx={{ ...stickyName, zIndex: 1 }} />
                      <TableCell component="th" scope="row">
                        <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
                          <Typography noWrap variant="body2">{school?.name ?? part.schoolId}</Typography>
                          {school ? <ErgStatusChip label={stage.label} tone={stage.tone} /> : null}
                        </Box>
                      </TableCell>
                      {totals(part)}
                    </TableRow>
                  );
                }),
              ];
            })}
          </TableBody>
        </ErgTable>
      </ErgDataTableShell>
    </>
  );
}
