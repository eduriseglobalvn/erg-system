import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import type { ClassroomStudent } from "@/domain/school/classroom-types";
import { lmsAssignmentReadQueryKeys } from "@/features/lms/api/lms-assignment-command-query";
import { cancelLmsStudentWithdrawal, requestLmsStudentWithdrawal } from "@/features/lms/api/lms-class-student-api";

export const WITHDRAWAL_PENDING_LABEL = "Chờ duyệt nghỉ";

/**
 * The teacher's «Báo nghỉ học»: the student stays in the class, marked as waiting, until the academic office confirms
 * (then the student leaves the teacher's lists and the login is locked) or turns the report down. Nothing is deleted.
 */
export function StudentWithdrawalReport({ student }: { student: ClassroomStudent }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const refresh = () => queryClient.invalidateQueries({ queryKey: lmsAssignmentReadQueryKeys.classWorkspaceRoot });
  const report = useMutation({
    mutationFn: () => requestLmsStudentWithdrawal({ classId: student.classId, studentId: student.id, reason }),
    onSuccess: async () => {
      toast.success(`Đã báo ${student.name} nghỉ học. Phòng đào tạo sẽ xác nhận.`);
      setOpen(false);
      setReason("");
      await refresh();
    },
  });
  const takeBack = useMutation({
    mutationFn: () => cancelLmsStudentWithdrawal({ classId: student.classId, studentId: student.id }),
    onSuccess: async () => {
      toast.success(`Đã rút lại báo nghỉ của ${student.name}.`);
      await refresh();
    },
  });

  if (student.pendingApproval) return null;

  if (student.withdrawalRequested) {
    return (
      <Alert
        severity="warning"
        action={<Button color="inherit" size="small" variant="text" disabled={takeBack.isPending} onClick={() => takeBack.mutate()}>Rút lại</Button>}
      >
        Đã báo nghỉ học, đang chờ phòng đào tạo xác nhận.{student.withdrawalReason ? ` Lý do: ${student.withdrawalReason}` : ""}
      </Alert>
    );
  }

  return (
    <>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", justifyContent: "space-between" }}>
        <Typography variant="body2" color="text.secondary">Học sinh không còn học lớp này nữa?</Typography>
        <Button color="error" size="small" variant="outlined" onClick={() => setOpen(true)} sx={{ flexShrink: 0 }}>Báo nghỉ học</Button>
      </Stack>
      <ErgDialog
        actions={
          <>
            <Button variant="text" onClick={() => setOpen(false)} disabled={report.isPending}>Hủy</Button>
            <ErgButton color="error" loading={report.isPending} onClick={() => report.mutate()}>Gửi báo nghỉ</ErgButton>
          </>
        }
        onClose={() => setOpen(false)}
        open={open}
        title={`Báo ${student.name} nghỉ học`}
      >
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Học sinh vẫn ở trong lớp cho tới khi phòng đào tạo xác nhận. Sau khi xác nhận, tài khoản bị khóa và học sinh không còn trong danh sách của thầy cô. Điểm, điểm danh và XP đã có được giữ nguyên.
          </Typography>
          <ErgTextField
            autoFocus
            multiline
            minRows={2}
            label="Lý do (không bắt buộc)"
            placeholder="Ví dụ: chuyển trường, nghỉ hẳn từ 02/01"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
        </Stack>
      </ErgDialog>
    </>
  );
}
