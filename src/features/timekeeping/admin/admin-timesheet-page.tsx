import { useState } from "react";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import Box from "@mui/material/Box";
import TablePagination from "@mui/material/TablePagination";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgEmptyState, ErgErrorState, ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField, ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgPageHeader } from "@/components/erg-mui/erg-page-header";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useMyAccess } from "@/platform/auth/access/my-access";
import { useAdminTimesheet, useAdminTimesheetAll, useTimekeepingSchools } from "../api/timekeeping-admin-query";
import { dayMonth, monthLabel, shiftPeriod, unitsVi } from "../components/my-timesheet/timesheet-summary";
import { periodOf } from "../components/punch/punch-format";
import { exportTimesheet, exportTimesheetAll } from "./export-timesheet";
import { PeriodLockAction } from "./period-lock-action";
import { PersonDayDialog } from "./person-day-dialog";
import { PeriodStageStepper } from "./period-stage-stepper";
import { SchoolFilter } from "./school-filter";
import { SymbolLegend } from "./symbol-legend";
import { TimesheetAllView } from "./timesheet-all-view";
import { TimesheetGrid } from "./timesheet-grid";
import { useAdminSearch } from "./use-admin-search";

/** `?schoolId=all`: the read-only sheet merged over every school the caller may read. */
const ALL_SCHOOLS = "all";
const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Teams arrive as raw department ids (no names yet): long ids are shortened so the filter stays readable. */
const teamLabel = (team: string) => (team.length > 12 ? `Tổ …${team.slice(-4)}` : team);

/** "01/11 – 30/11" of a yyyy-MM period. */
function periodRange(period: string) {
  const [year, month] = period.split("-").map(Number);
  return `${dayMonth(`${period}-01`)} – ${dayMonth(`${period}-${String(new Date(year, month, 0).getDate()).padStart(2, "0")}`)}`;
}

/**
 * A02: monthly sheet of a school with stage stepper, lock/reopen and payroll export. School and month live in
 * `?schoolId=&period=`; «Tất cả cơ sở» swaps the grid for the merged read-only view (no lock, no cell action).
 */
export function AdminTimesheetPage() {
  const canEdit = useMyAccess().canButton("admin.timesheet", "edit");
  const { search, update } = useAdminSearch("/employees/timesheet");
  const schools = useTimekeepingSchools();
  const currentPeriod = periodOf(new Date());
  const period = search.period && PERIOD_PATTERN.test(search.period) ? search.period : currentPeriod;
  const all = search.schoolId === ALL_SCHOOLS;
  const schoolId = all ? "" : search.schoolId ?? schools.data?.[0]?.id ?? "";
  const [q, setQ] = useState("");
  const [team, setTeam] = useState("");
  const [teams, setTeams] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(50);
  const [exporting, setExporting] = useState(false);
  const [confirmExport, setConfirmExport] = useState(false);
  const [openDay, setOpenDay] = useState<{ date: string; name: string; userId: string } | null>(null);
  const debouncedQ = useDebouncedValue(q.trim(), 300);
  const { data, isLoading, isError, refetch } = useAdminTimesheet({ schoolId, period, team: team || undefined, q: debouncedQ || undefined, page, size });
  const merged = useAdminTimesheetAll({ period, team: team || undefined, q: debouncedQ || undefined }, all);
  const rows = data?.rows ?? [];
  const mergedRows = merged.data?.rows ?? [];

  // Team options come from the rows seen so far (the API has no team list yet).
  const seen = (all ? mergedRows : rows).map((row) => row.team).filter((value): value is string => Boolean(value));
  if (seen.some((value) => !teams.includes(value))) setTeams([...new Set([...teams, ...seen])].sort());

  const reset = () => setPage(0);
  const openSchool = (next: string) => { setTeams([]); setTeam(""); reset(); update({ schoolId: next }); };
  const runExport = async () => {
    setConfirmExport(false);
    setExporting(true);
    try {
      await (all ? exportTimesheetAll(period) : exportTimesheet(schoolId, period));
    } finally {
      setExporting(false);
    }
  };
  const schoolName = schools.data?.find((school) => school.id === schoolId)?.name ?? "";
  const manySchools = mergedRows.filter((row) => (row.schools?.length ?? 0) > 1).length;
  const description = (all
    ? [`Kỳ ${periodRange(period)}`, "Tất cả cơ sở", merged.data ? `${mergedRows.length} nhân sự` : "", manySchools ? `${manySchools} người làm ở nhiều cơ sở` : ""]
    : [`Kỳ ${periodRange(period)}`, `Công chuẩn ${data?.standardUnits === undefined ? "—" : unitsVi(data.standardUnits)} công`, schoolName, data ? `${data.total ?? 0} nhân sự` : ""]).filter(Boolean).join(" · ");
  const teamOptions = [{ label: "Tất cả tổ", value: "" }, ...teams.map((value) => ({ label: teamLabel(value), value }))];

  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "minmax(0, 1fr)", px: { xs: 2, sm: 3 }, py: 2 }}>
      <ErgPageHeader
        description={description}
        primaryAction={all ? (
          <ErgButton disabled={!merged.data} loading={exporting} onClick={() => void runExport()} startIcon={<FileDownloadOutlinedIcon />} variant="outlined">Xuất bảng gộp</ErgButton>
        ) : (
          <>
            <ErgButton disabled={!schoolId} loading={exporting} onClick={() => (data?.stage === "LOCKED" ? void runExport() : setConfirmExport(true))} startIcon={<FileDownloadOutlinedIcon />} variant="outlined">Xuất cho tính lương</ErgButton>
            {data?.stage && canEdit ? <PeriodLockAction period={period} schoolId={schoolId} stage={data.stage} /> : null}
          </>
        )}
        title={`Bảng công tháng ${period.slice(5)}/${period.slice(0, 4)}`}
      />
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5 }}>
        <SchoolFilter allLabel="Tất cả cơ sở" allValue={ALL_SCHOOLS} allowAll={all || (schools.data?.length ?? 0) > 1} onChange={openSchool} schools={schools.data ?? []} value={all ? ALL_SCHOOLS : schoolId} />
        <Box sx={{ alignItems: "center", display: "flex", gap: 0.5 }}>
          <ErgIconButton label="Tháng trước" onClick={() => { reset(); update({ period: shiftPeriod(period, -1) }); }}><ChevronLeftIcon /></ErgIconButton>
          <Typography component="span" sx={{ minWidth: 112, textAlign: "center" }} variant="subtitle2">{monthLabel(period)}</Typography>
          <ErgIconButton disabled={period >= currentPeriod} label="Tháng sau" onClick={() => { reset(); update({ period: shiftPeriod(period, 1) }); }}><ChevronRightIcon /></ErgIconButton>
        </Box>
        <ErgSelect label="Tổ" onChange={(event) => { setTeam(event.target.value); reset(); }} options={teamOptions} size="small" sx={{ width: { xs: "100%", sm: 160 } }} value={team} />
        <ErgSearchField onChange={(event) => { setQ(event.target.value); reset(); }} placeholder="Tìm nhân sự" slotProps={{ htmlInput: { "aria-label": "Tìm nhân sự" } }} sx={{ width: { xs: "100%", sm: 240 } }} value={q} />
      </Box>
      {!all && data?.stage ? <PeriodStageStepper issues={data.issues} reviewUntil={data.reviewUntil} stage={data.stage} /> : null}
      {all ? null : <SymbolLegend />}
      {all ? (
        merged.isError ? (
          <ErgErrorState action={<ErgButton onClick={() => void merged.refetch()} variant="outlined">Tải lại</ErgButton>} description="Không tải được bảng công gộp. Bạn vẫn xem được từng cơ sở ở bộ chọn Cơ sở." title="Có lỗi xảy ra" />
        ) : !merged.data ? (
          <ErgSkeleton height={360} />
        ) : mergedRows.length === 0 ? (
          <ErgEmptyState description="Thử đổi tổ hoặc từ khoá tìm kiếm." title="Không có nhân sự phù hợp" />
        ) : (
          <TimesheetAllView data={merged.data} onOpenSchool={openSchool} />
        )
      ) : isError ? (
        <ErgErrorState action={<ErgButton onClick={() => void refetch()} variant="outlined">Tải lại</ErgButton>} description="Không tải được bảng công." title="Có lỗi xảy ra" />
      ) : !schoolId || isLoading || !data ? (
        <ErgSkeleton height={360} />
      ) : rows.length === 0 ? (
        <ErgEmptyState description="Thử đổi tổ hoặc từ khoá tìm kiếm." title="Không có nhân sự phù hợp" />
      ) : (
        <TimesheetGrid
          footer={
            <TablePagination
              component="div"
              count={data.total ?? 0}
              labelDisplayedRows={({ count, from, to }) => `${from}–${to} / ${count}`}
              labelRowsPerPage="Số dòng"
              onPageChange={(_, next) => setPage(next)}
              onRowsPerPageChange={(event) => { setSize(Number(event.target.value)); reset(); }}
              page={page}
              rowsPerPage={size}
              rowsPerPageOptions={[25, 50, 100]}
            />
          }
          onOpenDay={(row, date) => setOpenDay({ date, name: row.name ?? "", userId: row.userId as string })}
          period={period}
          rows={rows}
        />
      )}
      {openDay ? <PersonDayDialog {...openDay} onClose={() => setOpenDay(null)} /> : null}
      <ErgConfirmDialog
        confirmLabel="Vẫn xuất"
        description="Kỳ chưa chốt, số liệu có thể thay đổi. File xuất lúc này không nên dùng để tính lương chính thức."
        onCancel={() => setConfirmExport(false)}
        onConfirm={() => void runExport()}
        open={confirmExport}
        title="Xuất bảng công khi kỳ chưa chốt?"
      />
    </Box>
  );
}
