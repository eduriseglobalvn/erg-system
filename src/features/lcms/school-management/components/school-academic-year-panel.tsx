import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import { useState } from "react";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { formatDateVi } from "@/domain/formatters/format-date";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { useSchoolActions } from "@/features/lcms/school-management/hooks/use-school-actions";
import { panelTableSx, SchoolPanel } from "@/features/lcms/school-management/components/school-ui";

type Dates = { endsOn: string; startsOn: string };

/** Backend statuses are CURRENT / PLANNED / CLOSED. */
function yearStatusLabel(status: string) {
  return status === "CURRENT" ? "Hiện hành" : status === "PLANNED" ? "Chưa kích hoạt" : "Đã khóa";
}

/** dd/MM/yyyy field over a yyyy-MM-dd value ("" = no date); native type=date follows the browser locale and showed mm/dd. */
function DateField({ disabled, error, label, onChange, value }: { disabled?: boolean; error?: string; label: string; onChange: (value: string) => void; value: string }) {
  return (
    <DatePicker
      disabled={disabled}
      format="DD/MM/YYYY"
      label={label}
      onChange={(next) => onChange(next?.isValid() ? next.format("YYYY-MM-DD") : "")}
      slotProps={{ field: { clearable: true }, textField: { error: Boolean(error), fullWidth: true, helperText: error, size: "small" } }}
      value={value ? dayjs(value) : null}
    />
  );
}

const endBeforeStart = (dates: Dates) => Boolean(dates.startsOn && dates.endsOn && dates.endsOn < dates.startsOn);
const toInput = (dates: Dates) => ({ endsOn: dates.endsOn || undefined, startsOn: dates.startsOn || undefined });

/**
 * The selected school's academic year, set up inside the school itself: dates of the current year,
 * and "Sang năm học mới" which creates the next year with its own dates and closes the current one.
 */
export function SchoolAcademicYearPanel() {
  const { selectedSchool } = useSchoolManagementContext();
  const years = selectedSchool?.academicYears ?? [];
  const current = years.find((year) => year.status.toUpperCase() === "CURRENT");
  // Remount on a saved version so the date fields drop edits that are now stored.
  return <YearPanel current={current} key={`${current?.id ?? "none"}-${current?.version ?? 0}`} years={years} />;
}

type Year = NonNullable<NonNullable<ReturnType<typeof useSchoolManagementContext>["selectedSchool"]>["academicYears"]>[number];

function YearPanel({ current, years }: { current?: Year; years: Year[] }) {
  const { canUpdate } = useSchoolActions();
  const { activateYear, closeYear, createYear, isSaving, updateYear } = useSchoolManagementContext();
  const saved: Dates = { endsOn: current?.endsOn ?? "", startsOn: current?.startsOn ?? "" };
  const [dates, setDates] = useState<Dates>(saved);
  const [next, setNext] = useState<(Dates & { startYear: number }) | null>(null);
  const [closing, setClosing] = useState(false);
  const openNext = () => setNext({ endsOn: "", startYear: current ? current.startYear + 1 : new Date().getFullYear(), startsOn: "" });
  const changed = dates.startsOn !== saved.startsOn || dates.endsOn !== saved.endsOn;
  const others = years.filter((year) => year.id !== current?.id);

  async function createNext() {
    if (!next) return;
    // A failed save shows the global mutation toast; the dialog stays open for another try.
    await createYear({ activate: true, startYear: next.startYear, ...toInput(next) });
    setNext(null);
  }

  return (
    <LocalizationProvider adapterLocale="vi" dateAdapter={AdapterDayjs}>
      <SchoolPanel
        action={current ? <Chip color="success" label="Hiện hành" size="small" /> : canUpdate ? <Button disabled={isSaving} onClick={openNext} variant="outlined">Tạo năm học</Button> : undefined}
        title={current ? `Năm học ${current.displayName}` : "Chưa có năm học hiện hành"}
      >
        {current ? (
          <>
            <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(0, 1fr) minmax(0, 1fr) auto" } }}>
              <DateField disabled={!canUpdate} label="Ngày bắt đầu năm học" onChange={(startsOn) => setDates({ ...dates, startsOn })} value={dates.startsOn} />
              <DateField error={endBeforeStart(dates) ? "Ngày kết thúc phải sau ngày bắt đầu." : undefined} disabled={!canUpdate} label="Ngày kết thúc năm học" onChange={(endsOn) => setDates({ ...dates, endsOn })} value={dates.endsOn} />
              {canUpdate ? <Button disabled={!changed || endBeforeStart(dates) || isSaving} onClick={() => void updateYear(current.id, current.version, toInput(dates))} variant="outlined">Lưu ngày</Button> : null}
            </Box>
            <Typography color="text.secondary" variant="caption">
              Tuần 1 của sổ đầu bài và lịch dạy là tuần chứa ngày bắt đầu năm học; ngày đó là thứ Bảy hoặc Chủ nhật thì tính từ tuần kế tiếp.{current.startsOn ? "" : " Chưa đặt ngày thì tính từ 01/09."}
            </Typography>
            {/* Rare and hard to undo: kept apart from the date fields, in the danger colour, each behind a confirmation. */}
            {canUpdate ? <Box aria-label="Thao tác cuối năm" component="section" sx={{ borderTop: 1, borderColor: "divider", display: "flex", flexWrap: "wrap", gap: 1, pt: 2 }}>
              <Button color="error" disabled={isSaving} onClick={openNext} variant="outlined">Sang năm học mới</Button>
              <Button color="error" disabled={isSaving} onClick={() => setClosing(true)} variant="text">Khóa năm học</Button>
            </Box> : null}
          </>
        ) : null}
      </SchoolPanel>
      {others.length ? (
        <SchoolPanel title="Năm học khác">
          <TableContainer>
            <Table aria-label="Năm học khác" sx={{ ...panelTableSx, minWidth: 460 }}>
              <TableHead><TableRow><TableCell>Năm học</TableCell><TableCell>Thời gian</TableCell><TableCell>Trạng thái</TableCell><TableCell aria-label="Thao tác" /></TableRow></TableHead>
              <TableBody>
                {others.map((year) => (
                  <TableRow key={year.id}>
                    <TableCell sx={{ fontWeight: "fontWeightMedium" }}>{year.displayName}</TableCell>
                    <TableCell>{formatDateVi(year.startsOn) || "chưa đặt ngày"} – {formatDateVi(year.endsOn) || "chưa đặt ngày"}</TableCell>
                    <TableCell>{yearStatusLabel(year.status.toUpperCase())}</TableCell>
                    <TableCell align="right">{canUpdate && year.status.toUpperCase() === "PLANNED" ? <Button disabled={isSaving} onClick={() => void activateYear(year.id, year.version)} size="small" variant="text">Kích hoạt</Button> : null}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </SchoolPanel>
      ) : null}
      <ErgConfirmDialog
        confirmLabel="Khóa năm học"
        description={current ? `Năm học ${current.displayName} sẽ không còn là năm hiện hành; trường không có năm học hiện hành cho tới khi tạo hoặc kích hoạt năm khác.` : undefined}
        destructive
        loading={isSaving}
        onCancel={() => setClosing(false)}
        onConfirm={() => { if (current) void closeYear(current.id, current.version).then(() => setClosing(false)); }}
        open={closing && Boolean(current)}
        title="Khóa năm học?"
      />
      {next ? (
        <ErgDialog
          actions={<>
            <ErgButton onClick={() => setNext(null)} variant="text">Hủy</ErgButton>
            <ErgButton disabled={endBeforeStart(next) || next.startYear < 2000 || next.startYear > 2200} loading={isSaving} onClick={() => void createNext()}>{current ? "Sang năm học mới" : "Tạo năm học"}</ErgButton>
          </>}
          description={current ? `Năm học ${current.displayName} sẽ được khóa; lớp và học sinh vẫn giữ nguyên.` : undefined}
          maxWidth="xs"
          onClose={() => setNext(null)}
          open
          title={`Năm học ${next.startYear}–${next.startYear + 1}`}
        >
          <Box sx={{ display: "grid", gap: 2, pt: 1 }}>
            <ErgTextField label="Năm bắt đầu" onChange={(event) => setNext({ ...next, startYear: Number(event.target.value) })} slotProps={{ htmlInput: { max: 2200, min: 2000 } }} type="number" value={next.startYear} />
            <DateField label="Ngày bắt đầu năm học" onChange={(startsOn) => setNext({ ...next, startsOn })} value={next.startsOn} />
            <DateField error={endBeforeStart(next) ? "Ngày kết thúc phải sau ngày bắt đầu." : undefined} label="Ngày kết thúc năm học" onChange={(endsOn) => setNext({ ...next, endsOn })} value={next.endsOn} />
          </Box>
        </ErgDialog>
      ) : null}
    </LocalizationProvider>
  );
}
