import { useState } from "react";
import InputAdornment from "@mui/material/InputAdornment";
import { toast } from "sonner";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { useUpdateLmsAssignmentMutation } from "@/features/lms/api/lms-assignment-command-query";
import { dueInputToIso, toLocalDateInput } from "@/features/lms/components/exercise-bank/quick-assign-defaults";

/**
 * Đổi hạn nộp / thời gian làm của bài đã giao. Học sinh đang làm thấy hạn mới ngay (topic attempt:<id>):
 * thêm giờ áp dụng ngay, bớt giờ chỉ áp cho lượt làm sau.
 */
export function AssignmentTimingDialog({ assignmentId, dueAt, onClose }: { assignmentId: string; dueAt?: string | null; onClose: () => void }) {
  const initialDue = dueAt && !Number.isNaN(Date.parse(dueAt)) ? toLocalDateInput(new Date(dueAt)) : "";
  const [due, setDue] = useState(initialDue);
  const [minutes, setMinutes] = useState("");
  const mutation = useUpdateLmsAssignmentMutation();
  const dueChanged = due !== initialDue;
  const nextDueAt = dueChanged ? dueInputToIso(due) : null;
  const parsedMinutes = minutes.trim() === "" ? null : Number(minutes);
  const minutesValid = parsedMinutes === null || (Number.isInteger(parsedMinutes) && parsedMinutes >= 0 && parsedMinutes <= 240);
  const canSubmit = minutesValid && (parsedMinutes !== null || Boolean(nextDueAt)) && !mutation.isPending;

  async function submit() {
    if (!canSubmit) return;
    try {
      await mutation.mutateAsync({
        assignmentId,
        dueAt: nextDueAt,
        // 0 = bỏ giới hạn; null = giữ nguyên (API chỉ đổi trường khác null).
        maxDurationMinutes: parsedMinutes,
      });
      toast.success("Đã đổi thời gian. Học sinh đang làm thấy ngay.");
      onClose();
    } catch {
      toast.error("Không đổi được thời gian. Vui lòng thử lại.");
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
      <ErgTextField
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
