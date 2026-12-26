import Box from "@mui/material/Box";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputAdornment from "@mui/material/InputAdornment";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DateTimePicker } from "@mui/x-date-pickers/DateTimePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/vi";
import { ErgSelect, ErgTextField } from "@/components/erg-mui/erg-form";
import { assignScheduleError, futureStartHint, parseAssignDateTime } from "@/features/lms/components/assign-homework-recipient";
import { MAX_ASSIGN_COPIES, clampCopies } from "@/features/lms/components/assignment-kind";
import { AssignmentKindToggle, InfoTip, ReassignNotice } from "@/features/lms/components/assignment-kind-field";
import type { AssignHomeworkController } from "@/features/lms/components/use-assign-homework-controller";

const ASSIGN_DATE_FORMAT = "DD/MM/YYYY HH:mm:ss";
const SUPPLEMENTARY_HINT = "Không tính vào điểm trung bình chính và danh sách nợ bài; tối đa 50 XP/tuần.";

function toPickerValue(value: string): Dayjs | null {
  const iso = parseAssignDateTime(value);
  return iso ? dayjs(iso) : null;
}

export function AssignHomeworkSetupCard({ model }: { model: AssignHomeworkController }) {
  const {
    copies,
    setCopies,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    targetType,
    setTargetType,
    kind,
    setKind,
    reassignPreview,
    assignmentClass,
    supplementary,
    setSupplementary,
    maxDurationMinutes,
    setMaxDurationMinutes,
    selectedStudentIds,
  } = model;
  const pickerSlot = { textField: { size: "small" as const, fullWidth: true } };
  const startHint = futureStartHint(startDate);
  const scheduleError = assignScheduleError(startDate, endDate);

  return (
    <Box
      component="section"
      sx={{ bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: 2, flexShrink: 0, p: { xs: 2, md: 2.5 } }}
    >
      <Box sx={{ alignItems: "center", columnGap: 2, display: "flex", flexWrap: "wrap", mb: 1.5 }}>
        <Typography component="h2" sx={{ flexGrow: 1 }} variant="subtitle1">Thiết lập giao bài</Typography>
        <Box sx={{ alignItems: "center", display: "flex" }}>
          <FormControlLabel
            control={<Switch checked={supplementary} onChange={(event) => setSupplementary(event.target.checked)} size="small" />}
            label="Bài bổ sung"
            sx={{ mr: 0.5 }}
          />
          <InfoTip text={SUPPLEMENTARY_HINT} />
        </Box>
        <Typography color="text.secondary" variant="body2">{selectedStudentIds.size} học sinh đã chọn</Typography>
      </Box>
      <LocalizationProvider adapterLocale="vi" dateAdapter={AdapterDayjs}>
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(auto-fit, minmax(180px, 1fr))" } }}>
          <ErgSelect
            label="Đối tượng giao bài"
            onChange={(event) => setTargetType(event.target.value as "grade" | "class" | "group")}
            options={[
              { label: "Giao theo khối", value: "grade" },
              { label: "Giao theo lớp", value: "class" },
              { label: "Giao theo nhóm học tập", value: "group" },
            ]}
            size="small"
            value={targetType}
          />
          <ErgTextField
            label="Số lần giao"
            onChange={(event) => setCopies(clampCopies(event.target.value))}
            size="small"
            slotProps={{ htmlInput: { max: MAX_ASSIGN_COPIES, min: 1 } }}
            type="number"
            value={copies}
          />
          <AssignmentKindToggle kind={kind} onChange={setKind} />
          {kind === "testing" ? (
          <ErgTextField
            label="Thời gian làm bài (phút)"
            onChange={(event) => setMaxDurationMinutes(Math.min(240, Math.max(0, Math.round(Number(event.target.value)) || 0)))}
            size="small"
            slotProps={{
              htmlInput: { max: 240, min: 0, placeholder: "Không giới hạn" },
              input: { endAdornment: <InputAdornment position="end">phút</InputAdornment> },
            }}
            type="number"
            value={maxDurationMinutes || ""}
          />
          ) : null}
          <DateTimePicker
            ampm={false}
            format="DD/MM/YYYY HH:mm"
            label="Ngày bắt đầu"
            onChange={(next) => next?.isValid() && setStartDate(next.format(ASSIGN_DATE_FORMAT))}
            slotProps={{ textField: { ...pickerSlot.textField, helperText: startHint, color: startHint ? "warning" : undefined } }}
            value={toPickerValue(startDate)}
          />
          <DateTimePicker
            ampm={false}
            format="DD/MM/YYYY HH:mm"
            label="Ngày kết thúc"
            minDateTime={toPickerValue(startDate) ?? undefined}
            onChange={(next) => next?.isValid() && setEndDate(next.format(ASSIGN_DATE_FORMAT))}
            slotProps={{ textField: { ...pickerSlot.textField, error: Boolean(scheduleError), helperText: scheduleError } }}
            value={toPickerValue(endDate)}
          />
          <ReassignNotice classLabel={assignmentClass?.className ?? ""} preview={reassignPreview} />
        </Box>
      </LocalizationProvider>
    </Box>
  );
}
