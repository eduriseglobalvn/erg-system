import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { formatDateVi } from "@/domain/formatters/format-date";
import { SchoolPageShell } from "@/features/lcms/school-management/components/school-page-shell";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";

/** `yearId` set = dates of an existing year; unset = a new year. */
type YearForm = { activate: boolean; endsOn: string; startYear: number; startsOn: string; version: number; yearId?: string };

/** Backend statuses are CURRENT / PLANNED / CLOSED. */
function yearStatusLabel(status: string) {
  return status === "CURRENT" ? "Hiện hành" : status === "PLANNED" ? "Chưa kích hoạt" : "Đã khóa";
}

export default function SchoolAcademicYearsScreen() {
  const { activateYear, closeYear, createYear, isLoading, isSaving, selectedSchool, updateYear } = useSchoolManagementContext();
  const [form, setForm] = useState<YearForm | null>(null);
  const years = selectedSchool?.academicYears ?? [];
  const badDates = Boolean(form?.startsOn && form.endsOn && form.endsOn < form.startsOn);

  async function save() {
    if (!form) return;
    const dates = { endsOn: form.endsOn || undefined, startsOn: form.startsOn || undefined };
    // A failed save shows the global mutation toast; the dialog stays open for another try.
    if (form.yearId) await updateYear(form.yearId, form.version, dates);
    else await createYear({ activate: form.activate, startYear: form.startYear, ...dates });
    setForm(null);
  }

  return <SchoolPageShell title="Năm học & học kỳ" description="Thiết lập chu kỳ đào tạo và phạm vi dữ liệu vận hành của trường." action={<Button disabled={!selectedSchool} onClick={() => setForm({ activate: true, endsOn: "", startYear: new Date().getFullYear(), startsOn: "", version: 0 })} startIcon={<AddRoundedIcon />} variant="contained">Tạo năm học</Button>}>
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "repeat(3, 1fr)" } }}>
      {isLoading ? Array.from({ length: 3 }, (_, index) => <Skeleton height={220} key={index} variant="rounded" />) : years.map((year) => {
        const status = year.status.toUpperCase();
        const current = status === "CURRENT";
        return (
          <Paper key={year.id} variant="outlined" sx={{ p: 2.5 }}>
            <Box sx={{ alignItems: "center", display: "flex", justifyContent: "space-between" }}>
              <CalendarMonthRoundedIcon color="primary" />
              <Chip color={current ? "success" : status === "PLANNED" ? "warning" : "default"} label={yearStatusLabel(status)} size="small" />
            </Box>
            <Typography sx={{ mt: 2 }} variant="h2">{year.displayName}</Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }} variant="body2">
              {formatDateVi(year.startsOn) || "Chưa đặt ngày bắt đầu"} — {formatDateVi(year.endsOn) || "Chưa đặt ngày kết thúc"}
            </Typography>
            {year.startsOn ? null : <Typography color="text.secondary" sx={{ display: "block", mt: 0.5 }} variant="caption">Chưa có ngày bắt đầu: tuần 1 của sổ đầu bài và lịch dạy tính từ 01/09.</Typography>}
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 2 }}>
              {status !== "CLOSED" ? <Button disabled={isSaving} onClick={() => setForm({ activate: false, endsOn: year.endsOn ?? "", startYear: year.startYear, startsOn: year.startsOn ?? "", version: year.version, yearId: year.id })} variant="outlined">Đặt ngày</Button> : null}
              {status === "PLANNED" ? <Button disabled={isSaving} onClick={() => void activateYear(year.id, year.version)} variant="outlined">Kích hoạt</Button> : null}
              {current ? <Button color="warning" disabled={isSaving} onClick={() => void closeYear(year.id, year.version)} variant="outlined">Khóa năm học</Button> : null}
            </Box>
          </Paper>
        );
      })}
      {!isLoading && !years.length ? <Paper variant="outlined" sx={{ gridColumn: "1/-1", p: 4, textAlign: "center" }}><Typography variant="subtitle1">Chưa có năm học</Typography><Typography color="text.secondary" variant="body2">Tạo năm học đầu tiên để đồng bộ khối học.</Typography></Paper> : null}
    </Box>
    {form ? (
      <ErgDialog
        actions={<>
          <ErgButton onClick={() => setForm(null)} variant="text">Hủy</ErgButton>
          <ErgButton disabled={badDates || form.startYear < 2000 || form.startYear > 2200} loading={isSaving} onClick={() => void save()}>{form.yearId ? "Lưu ngày" : "Tạo năm học"}</ErgButton>
        </>}
        description="Tuần 1 của sổ đầu bài, báo giảng và lịch dạy là tuần chứa ngày bắt đầu năm học."
        maxWidth="xs"
        onClose={() => setForm(null)}
        open
        title={form.yearId ? `Ngày của năm học ${form.startYear}–${form.startYear + 1}` : "Tạo năm học"}
      >
        <Box sx={{ display: "grid", gap: 2 }}>
          {form.yearId ? null : <ErgTextField label="Năm bắt đầu" onChange={(event) => setForm({ ...form, startYear: Number(event.target.value) })} slotProps={{ htmlInput: { max: 2200, min: 2000 } }} type="number" value={form.startYear} />}
          <ErgTextField label="Ngày bắt đầu năm học" onChange={(event) => setForm({ ...form, startsOn: event.target.value })} slotProps={{ inputLabel: { shrink: true } }} type="date" value={form.startsOn} />
          <ErgTextField error={badDates} helperText={badDates ? "Ngày kết thúc phải sau ngày bắt đầu." : undefined} label="Ngày kết thúc năm học" onChange={(event) => setForm({ ...form, endsOn: event.target.value })} slotProps={{ inputLabel: { shrink: true } }} type="date" value={form.endsOn} />
          {form.yearId ? null : <FormControlLabel control={<Checkbox checked={form.activate} onChange={(event) => setForm({ ...form, activate: event.target.checked })} />} label="Kích hoạt ngay sau khi tạo" />}
        </Box>
      </ErgDialog>
    ) : null}
  </SchoolPageShell>;
}
