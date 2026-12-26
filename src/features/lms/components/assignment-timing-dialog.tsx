import { useState } from "react";
import Alert from "@mui/material/Alert";
import InputAdornment from "@mui/material/InputAdornment";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DateTimePicker } from "@mui/x-date-pickers/DateTimePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import { toast } from "sonner";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { useUpdateLmsAssignmentMutation } from "@/features/lms/api/lms-assignment-command-query";
import { dueInputToIso, isPastDue, toLocalDateInput } from "@/features/lms/components/exercise-bank/quick-assign-defaults";
import { opensLater } from "@/features/lms/components/homework-panel";
import { formatDateTimeVi, formatTimeVi } from "@/domain/formatters/format-date";

/**
 * Đổi giờ mở / hạn nộp / thời gian làm của bài đã giao. Học sinh đang làm thấy hạn mới ngay (topic attempt:<id>):
 * thêm giờ áp dụng ngay, bớt giờ chỉ áp cho lượt làm sau.
 */
export function AssignmentTimingDialog({ assignmentId, dueAt, startAt, onClose }: { assignmentId: string; dueAt?: string | null; startAt?: string | null; onClose: () => void }) {
  const initialDue = dueAt && !Number.isNaN(Date.parse(dueAt)) ? toLocalDateInput(new Date(dueAt)) : "";
  const notOpenYet = opensLater({ startAt });
  const initialStart = startAt && !Number.isNaN(Date.parse(startAt)) ? `${toLocalDateInput(new Date(startAt))}T${formatTimeVi(startAt)}` : "";
  const [start, setStart] = useState(initialStart);
  const [due, setDue] = useState(initialDue);
  const [minutes, setMinutes] = useState("");
  const mutation = useUpdateLmsAssignmentMutation();
  const dueChanged = due !== initialDue;
  const nextDueAt = dueChanged ? dueInputToIso(due) : null;
  const nextStartAt = start && start !== initialStart ? new Date(start).toISOString() : null;
  const effectiveDue = nextDueAt ?? dueAt;
  const effectiveStart = nextStartAt ?? startAt;
  const startAfterDue = Boolean((nextStartAt || nextDueAt) && effectiveStart && effectiveDue && Date.parse(effectiveStart) >= Date.parse(effectiveDue));
  // Allowed: it closes the assignment early.
  const duePast = isPastDue(nextDueAt);
  const parsedMinutes = minutes.trim() === "" ? null : Number(minutes);
  const minutesValid = parsedMinutes === null || (Number.isInteger(parsedMinutes) && parsedMinutes >= 0 && parsedMinutes <= 240);
  const canSubmit = minutesValid && !startAfterDue && (parsedMinutes !== null || Boolean(nextDueAt) || Boolean(nextStartAt)) && !mutation.isPending;

  async function submit() {
    if (!canSubmit) return;
    try {
      await mutation.mutateAsync({
        assignmentId,
        dueAt: nextDueAt,
        startAt: nextStartAt,
        // 0 = bỏ giới hạn; null = giữ nguyên (API chỉ đổi trường khác null).
        maxDurationMinutes: parsedMinutes,
      });
      toast.success("Đã đổi thời gian. Học sinh đang làm thấy ngay.");
      onClose();
    } catch {
      toast.error("Không đổi được thời gian. Vui lòng thử lại.");
    }
  }

  async function openNow() {
    try {
      await mutation.mutateAsync({ assignmentId, startAt: new Date().toISOString() });
      toast.success("Đã mở bài. Học sinh làm được ngay.");
      onClose();
    } catch {
      toast.error("Không mở được bài. Vui lòng thử lại.");
    }
  }

  return (
    <ErgDialog
      actions={
        <>
          <ErgButton onClick={onClose} variant="text">Hủy</ErgButton>
          <ErgButton disabled={!canSubmit} loading={mutation.isPending} onClick={submit} variant="contained">Lưu</ErgButton>
        </>
      }
      description="Thêm giờ áp dụng ngay cho học sinh đang làm; bớt giờ chỉ áp cho lượt làm sau."
      onClose={onClose}
      open
      title="Đổi thời gian"
    >
      {notOpenYet ? (
        <Alert
          action={<ErgButton disabled={mutation.isPending} onClick={openNow} size="small" variant="outlined">Mở ngay</ErgButton>}
          severity="warning"
          sx={{ alignItems: "center", mb: 1 }}
        >
          Bài mở lúc {formatDateTimeVi(startAt)}. Trước giờ này học sinh chưa làm được.
        </Alert>
      ) : null}
      {/* Not a native datetime-local: that one shows AM/PM in an English browser, how 12:41 became 00:41 (#132). */}
      <LocalizationProvider adapterLocale="vi" dateAdapter={AdapterDayjs}>
        <DateTimePicker
          ampm={false}
          format="DD/MM/YYYY HH:mm"
          label="Giờ mở bài"
          onChange={(next) => setStart(next?.isValid() ? next.format("YYYY-MM-DDTHH:mm") : "")}
          slotProps={{ textField: { error: startAfterDue, fullWidth: true, helperText: startAfterDue ? "Giờ mở phải trước hạn nộp." : "Trước giờ này học sinh chưa làm được.", sx: { mb: 2, mt: 1 } } }}
          value={start ? dayjs(start) : null}
        />
      </LocalizationProvider>
      <ErgTextField
        helperText={duePast ? "Hạn này đã qua: lưu xong, học sinh chưa làm sẽ không bắt đầu được nữa." : undefined}
        label="Hạn nộp (23:59)"
        onChange={(event) => setDue(event.target.value)}
        slotProps={{ inputLabel: { shrink: true } }}
        sx={{ mb: 2, mt: 1 }}
        type="date"
        value={due}
      />
      <ErgTextField
        error={!minutesValid}
        helperText="Để trống: giữ nguyên. Nhập 0: không giới hạn thời gian."
        label="Thời gian làm bài"
        onChange={(event) => setMinutes(event.target.value)}
        slotProps={{ htmlInput: { max: 240, min: 0 }, input: { endAdornment: <InputAdornment position="end">phút</InputAdornment> } }}
        type="number"
        value={minutes}
      />
    </ErgDialog>
  );
}
