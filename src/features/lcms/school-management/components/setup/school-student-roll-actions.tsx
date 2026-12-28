import Button from "@mui/material/Button";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { declineSchoolStudentWithdrawal, setSchoolStudentOnRoll } from "@/features/lcms/school-management/api/school-management-api";
import type { SchoolStudent } from "@/features/lcms/school-management/types/school-management-types";

/** True while a teacher's report that the student left waits for the academic office. */
export function awaitsWithdrawalDecision(student: SchoolStudent) {
  return Boolean(student.withdrawal) && (student.status === "studying" || student.status === "at-risk");
}

/** Suspended for a while, or left: hidden from teachers, login closed. */
export function isAway(student: SchoolStudent) {
  return student.status === "inactive" || student.status === "left";
}

/**
 * The academic office's side of «học sinh nghỉ học»: confirm or turn down a teacher's report, take a student off the
 * roll directly, or put one back. Taking a student off the roll locks the login and hides the student from teachers;
 * scores, attendance and XP stay.
 */
export function SchoolStudentRollActions({
  classId,
  onChanged,
  schoolId,
  student,
}: {
  classId: string;
  onChanged: () => Promise<unknown> | void;
  schoolId: string;
  student: SchoolStudent;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const waiting = awaitsWithdrawalDecision(student);
  const setOnRoll = useMutation({
    mutationFn: (onRoll: boolean) => setSchoolStudentOnRoll(schoolId, student.id, onRoll),
    onSuccess: async (_, onRoll) => {
      toast.success(onRoll ? `${student.fullName} đã học lại, tài khoản mở lại.` : `${student.fullName} đã nghỉ học, tài khoản đã khóa.`);
      setConfirmOpen(false);
      await onChanged();
    },
  });
  const decline = useMutation({
    mutationFn: () => declineSchoolStudentWithdrawal(classId, student.id),
    onSuccess: async () => {
      toast.success(`Đã từ chối báo nghỉ. ${student.fullName} vẫn học bình thường.`);
      await onChanged();
    },
  });
  const busy = setOnRoll.isPending || decline.isPending;

  if (student.status === "pending") return null;
  const comeBack = <Button disabled={busy} onClick={() => setOnRoll.mutate(true)} size="small" variant="outlined">Cho học lại</Button>;
  if (student.status === "left") return comeBack;

  return (
    <>
      {student.status === "inactive" ? comeBack : null}
      {waiting ? (
        <>
          <Button color="error" disabled={busy} onClick={() => setConfirmOpen(true)} size="small" variant="outlined">Xác nhận nghỉ</Button>
          <Button disabled={busy || !classId} onClick={() => decline.mutate()} size="small" variant="text">Từ chối</Button>
        </>
      ) : (
        <Button color="error" disabled={busy} onClick={() => setConfirmOpen(true)} size="small" variant="text">Cho nghỉ học</Button>
      )}
      <ErgConfirmDialog
        confirmLabel={waiting ? "Xác nhận nghỉ" : "Cho nghỉ học"}
        description={
          waiting
            ? `${student.withdrawal?.requestedBy || "Giáo viên"} báo ${student.fullName} (${student.className || "chưa có lớp"}) nghỉ học${student.withdrawal?.reason ? `. Lý do: ${student.withdrawal.reason}` : "."}`
            : `Cho ${student.fullName} (${student.className || "chưa có lớp"}) nghỉ học?`
        }
        destructive
        impact="Tài khoản học sinh bị khóa và học sinh không còn trong danh sách của giáo viên. Điểm, điểm danh và XP đã có được giữ nguyên. Có thể cho học lại bất cứ lúc nào."
        loading={setOnRoll.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => setOnRoll.mutate(false)}
        open={confirmOpen}
        title="Học sinh nghỉ học"
      />
    </>
  );
}
