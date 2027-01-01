import { useState } from "react";
import Alert from "@mui/material/Alert";
import InputAdornment from "@mui/material/InputAdornment";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DateTimePicker } from "@mui/x-date-pickers/DateTimePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/vi";
import { toast } from "sonner";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { useUpdateLmsAssignmentMutation } from "@/features/lms/api/lms-assignment-command-query";
import { isPastDue } from "@/features/lms/components/exercise-bank/quick-assign-defaults";
import { opensLater } from "@/features/lms/components/homework-panel";
import { formatDateTimeVi } from "@/domain/formatters/format-date";

/**
 * Đổi giờ mở / hạn nộp / thời gian làm của bài đã giao. Học sinh đang làm thấy hạn mới ngay (topic attempt:<id>):
 * thêm giờ áp dụng ngay, bớt giờ chỉ áp cho lượt làm sau.
 */
type Props = {
  assignmentId: string;
  dueAt?: string | null;
  startAt?: string | null;
  /** undefined: not read yet. null or 0: the quiz's own time applies. */
  maxDurationMinutes?: number | null;
  /** Only a test runs on the quiz's own clock; practice without minutes has no limit. */
  testing?: boolean;
  /** A test somebody has already handed in: a later deadline hides the published results again. */
  resultsAtRisk?: boolean;
  onClose: () => void;
};

const toPicker = (iso?: string | null) => (iso && !Number.isNaN(Date.parse(iso)) ? dayjs(iso) : null);
/** The ISO instant to send, or null when the field is untouched or shows the same minute. */
const changedTo = (edited: Dayjs | null | undefined, current: Dayjs | null) =>
  edited?.isValid() && !edited.isSame(current, "minute") ? edited.startOf("minute").toISOString() : null;

export function AssignmentTimingDialog({ assignmentId, dueAt, startAt, maxDurationMinutes, testing, resultsAtRisk, onClose }: Props) {
  const notOpenYet = opensLater({ startAt });
  // undefined = not touched: the field follows what the page reads, also when that arrives or changes behind the dialog.
  const [startEdit, setStart] = useState<Dayjs | null>();
  const [dueEdit, setDue] = useState<Dayjs | null>();
  const [minutesEdit, setMinutes] = useState<string>();
  const mutation = useUpdateLmsAssignmentMutation();
  const initialStart = toPicker(startAt);
  const initialDue = toPicker(dueAt);
  const start = startEdit === undefined ? initialStart : startEdit;
  const due = dueEdit === undefined ? initialDue : dueEdit;
  const ownMinutes = maxDurationMinutes || 0;
  const minutes = minutesEdit ?? (ownMinutes ? String(ownMinutes) : "");
  const nextStartAt = changedTo(startEdit, initialStart);
  const nextDueAt = changedTo(dueEdit, initialDue);
  const effectiveDue = nextDueAt ?? dueAt;
  const effectiveStart = nextStartAt ?? startAt;
  const startAfterDue = Boolean((nextStartAt || nextDueAt) && effectiveStart && effectiveDue && Date.parse(effectiveStart) >= Date.parse(effectiveDue));
  // A missing opening time is "keep the old one" to the API too.
  const startError =
    start && !start.isValid() ? "Ngày giờ chưa đủ."
    : !start && initialStart ? "Không bỏ được giờ mở. Chọn ngày giờ khác."
    : startAfterDue ? "Giờ mở phải trước hạn nộp."
    : "";
  // The API reads a missing deadline as "keep the old one", so an emptied field must not pass for "no deadline".
  const dueError = due && !due.isValid() ? "Ngày giờ chưa đủ." : !due && initialDue ? "Không bỏ được hạn nộp. Chọn ngày giờ khác." : "";
  // Allowed: a deadline in the past closes the assignment early.
  const duePast = isPastDue(nextDueAt);
  const typed = minutesEdit?.trim();
  const minutesError =
    typed === "" && ownMinutes ? "Nhập 0 nếu muốn bỏ số phút riêng."
    : typed && !(/^\d+$/.test(typed) && Number(typed) <= 240) ? "Nhập số nguyên từ 0 đến 240."
    : "";
  const nextMinutes = !minutesError && typed && (maxDurationMinutes === undefined || Number(typed) !== ownMinutes) ? Number(typed) : null;
  const quizClock = testing ? "dùng thời gian của đề" : "không giới hạn thời gian";
  const minutesHelp =
    maxDurationMinutes === undefined
      ? `Để trống: giữ nguyên. Nhập 0: ${quizClock}.`
      : ownMinutes
        ? `Nhập 0: bỏ số phút riêng, ${testing ? "làm theo thời gian của đề" : quizClock}.`
        : `Bài này chưa đặt số phút riêng: đang ${testing ? "tính theo thời gian của đề" : quizClock}.`;
  const changed = Boolean(nextStartAt || nextDueAt) || nextMinutes !== null;
  const canSubmit = changed && !startError && !dueError && !minutesError && !mutation.isPending;

  async function submit() {
    if (!canSubmit) return;
    try {
      // null = keep (the API only changes what is not null); 0 minutes = no number of its own.
      await mutation.mutateAsync({ assignmentId, dueAt: nextDueAt, startAt: nextStartAt, maxDurationMinutes: nextMinutes });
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
          onChange={setStart}
          slotProps={{ textField: { error: Boolean(startError), fullWidth: true, helperText: startError || "Trước giờ này học sinh chưa làm được.", sx: { mb: 2, mt: 1 } } }}
          value={start}
        />
        <DateTimePicker
          ampm={false}
          format="DD/MM/YYYY HH:mm"
          label="Hạn nộp"
          onChange={setDue}
          // A day picked where there was no deadline starts at the end of that day.
          referenceDate={dayjs().hour(23).minute(59)}
          slotProps={{ textField: { error: Boolean(dueError), fullWidth: true, helperText: dueError || (duePast ? "Hạn này đã qua: lưu xong, học sinh chưa làm sẽ không bắt đầu được nữa." : undefined), sx: { mb: 2, mt: 1 } } }}
          value={due}
        />
      </LocalizationProvider>
      {resultsAtRisk && nextDueAt && initialDue && Date.parse(nextDueAt) > initialDue.valueOf() ? (
        <Alert severity="warning" sx={{ mb: 2 }}>Đã có em nộp bài: kết quả đã công bố sẽ ẩn lại tới hạn nộp mới.</Alert>
      ) : null}
      <ErgTextField
        error={Boolean(minutesError)}
        helperText={minutesError || minutesHelp}
        label="Thời gian làm bài"
        onChange={(event) => setMinutes(event.target.value)}
        slotProps={{ htmlInput: { inputMode: "numeric" }, input: { endAdornment: <InputAdornment position="end">phút</InputAdornment> } }}
        value={minutes}
      />
    </ErgDialog>
  );
}
