import Box from "@mui/material/Box";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputAdornment from "@mui/material/InputAdornment";
import Switch from "@mui/material/Switch";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DateTimePicker } from "@mui/x-date-pickers/DateTimePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/vi";

import { ErgTextField } from "@/components/erg-mui/erg-form";
import { AssignStepCard } from "@/features/lms/components/assign-homework-desktop-view/assign-step-card";
import { assignScheduleError, futureStartHint, parseAssignDateTime } from "@/features/lms/components/assign-homework-recipient";
import { COPIES_HINT, MAX_ASSIGN_COPIES, clampCopies } from "@/features/lms/components/assignment-kind";
import { InfoTip } from "@/features/lms/components/assignment-kind-field";
import type { AssignHomeworkController } from "@/features/lms/components/use-assign-homework-controller";

const ASSIGN_DATE_FORMAT = "DD/MM/YYYY HH:mm:ss";
const SUPPLEMENTARY_HINT = "Không tính vào điểm trung bình chính và danh sách nợ bài; tối đa 50 XP/tuần.";

function toPickerValue(value: string): Dayjs | null {
  const iso = parseAssignDateTime(value);
  return iso ? dayjs(iso) : null;
}

/** Part 4: open and due time, the time limit of a test, how many copies, and «Bài bổ sung». */
export function ScheduleStep({ model: m }: { model: AssignHomeworkController }) {
  const startHint = futureStartHint(m.startDate);
  const scheduleError = assignScheduleError(m.startDate, m.endDate);
  return (
    <AssignStepCard
      aside={
        <Box sx={{ alignItems: "center", display: "flex" }}>
          <FormControlLabel control={<Switch checked={m.supplementary} onChange={(event) => m.setSupplementary(event.target.checked)} size="small" />} label="Bài bổ sung" sx={{ mr: 0.5 }} />
          <InfoTip text={SUPPLEMENTARY_HINT} />
        </Box>
      }
      number={4}
      title="Thời gian"
    >
      <LocalizationProvider adapterLocale="vi" dateAdapter={AdapterDayjs}>
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(2, minmax(0, 1fr))", pt: 0.5 }}>
          <DateTimePicker
            ampm={false}
            format="DD/MM/YYYY HH:mm"
            label="Ngày bắt đầu"
            onChange={(next) => next?.isValid() && m.setStartDate(next.format(ASSIGN_DATE_FORMAT))}
            slotProps={{ textField: { color: startHint ? "warning" : undefined, fullWidth: true, helperText: startHint, size: "small" } }}
            value={toPickerValue(m.startDate)}
          />
          <DateTimePicker
            ampm={false}
            format="DD/MM/YYYY HH:mm"
            label="Hạn nộp"
            minDateTime={toPickerValue(m.startDate) ?? undefined}
            onChange={(next) => next?.isValid() && m.setEndDate(next.format(ASSIGN_DATE_FORMAT))}
            slotProps={{ textField: { error: Boolean(scheduleError), fullWidth: true, helperText: scheduleError, size: "small" } }}
            value={toPickerValue(m.endDate)}
          />
          <ErgTextField
            helperText={COPIES_HINT}
            label="Số lần giao"
            onChange={(event) => m.setCopies(clampCopies(event.target.value))}
            size="small"
            slotProps={{ htmlInput: { max: MAX_ASSIGN_COPIES, min: 1 } }}
            type="number"
            value={m.copies}
          />
          {m.kind === "testing" ? (
            <ErgTextField
              label="Thời gian làm bài (phút)"
              onChange={(event) => m.setMaxDurationMinutes(Math.min(240, Math.max(0, Math.round(Number(event.target.value)) || 0)))}
              size="small"
              slotProps={{
                htmlInput: { max: 240, min: 0, placeholder: "Không giới hạn" },
                input: { endAdornment: <InputAdornment position="end">phút</InputAdornment> },
              }}
              type="number"
              value={m.maxDurationMinutes || ""}
            />
          ) : null}
        </Box>
      </LocalizationProvider>
    </AssignStepCard>
  );
}
