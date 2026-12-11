import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { lmsAssignmentReadQueryKeys } from "@/features/lms/api/lms-assignment-command-query";
import { createLmsClassStudent } from "@/features/lms/api/lms-class-student-api";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";

const EMPTY_FORM = { fullName: "", studentCode: "", birthday: "", parentPhone: "" };

export function ClassAddStudentDialog({
  classId,
  onClose,
  open,
  schoolId,
}: {
  classId: string;
  onClose: () => void;
  open: boolean;
  schoolId: string;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY_FORM);
  const mutation = useMutation({
    mutationFn: () => createLmsClassStudent({ ...form, classId, schoolId }),
    onSuccess: async (created) => {
      // A teacher's new student waits for the academic office before it can log in.
      if (created.status?.toUpperCase() === "PENDING_APPROVAL") {
        toast.success(`Đã thêm ${form.fullName.trim()}. Học sinh chờ PĐT duyệt rồi mới đăng nhập được.`);
      } else {
        toast.success(`Đã thêm học sinh ${form.fullName.trim()} vào lớp`);
      }
      setForm(EMPTY_FORM);
      onClose();
      await queryClient.invalidateQueries({ queryKey: lmsAssignmentReadQueryKeys.classWorkspaceRoot });
    },
  });
  const set = (key: keyof typeof EMPTY_FORM) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  return (
    <ErgDialog
      actions={
        <>
          <Button variant="text" onClick={onClose} disabled={mutation.isPending}>Hủy</Button>
          <ErgButton loading={mutation.isPending} disabled={!form.fullName.trim()} onClick={() => mutation.mutate()}>
            Thêm học sinh
          </ErgButton>
        </>
      }
      onClose={onClose}
      open={open}
      title="Thêm học sinh vào lớp"
    >
      <Stack spacing={2} sx={{ pt: 1 }}>
        <ErgTextField autoFocus required label="Họ và tên" value={form.fullName} onChange={set("fullName")} />
        <ErgTextField label="Mã học sinh (để trống nếu muốn hệ thống tự cấp)" value={form.studentCode} onChange={set("studentCode")} />
        <ErgTextField
          label="Ngày sinh"
          type="date"
          value={form.birthday}
          onChange={set("birthday")}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <ErgTextField label="Số điện thoại phụ huynh" value={form.parentPhone} onChange={set("parentPhone")} />
      </Stack>
    </ErgDialog>
  );
}
