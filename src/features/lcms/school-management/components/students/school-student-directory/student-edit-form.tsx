import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ErgButton, ErgTextField } from "@/components/erg-mui";
import { todayInput } from "@/domain/formatters/format-date";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";
import { schoolManagementQueryKeys, updateSchoolStudent } from "@/features/lcms/school-management/api/school-management-api";
import type { PartnerSchool, SchoolStudent } from "@/features/lcms/school-management/types/school-management-types";

/** Edits a student; «Tạm ngưng» keeps them in the admin list, hides them from teachers and closes their login (backend). */
export function StudentEditForm({ onCancel, onSaved, onShowSuspended, school, student }: {
  onCancel: () => void;
  onSaved: () => void;
  /** Filters the list to the suspended students. */
  onShowSuspended: () => void;
  school: PartnerSchool;
  student: SchoolStudent;
}) {
  const wasSuspended = student.status === "inactive";
  const [fullName, setFullName] = useState(student.fullName);
  const [classId, setClassId] = useState(student.academicClassId ?? "");
  const [birthDate, setBirthDate] = useState(student.birthDate);
  const [guardianPhone, setGuardianPhone] = useState(student.guardianPhone);
  const [suspended, setSuspended] = useState(wasSuspended);
  const [submitted, setSubmitted] = useState(false);

  const nameError = fullName.trim() ? "" : "Nhập họ và tên học sinh.";
  const phoneError = !guardianPhone.trim() || /^0\d{9}$/.test(guardianPhone.replace(/[\s.]/g, "")) ? "" : "Số điện thoại gồm 10 số, bắt đầu bằng 0.";
  // The API keeps the stored date when none is sent, so a known date can be changed but not emptied.
  const birthError = !birthDate && student.birthDate ? "Nhập ngày sinh." : birthDate > todayInput() ? "Ngày sinh không thể ở tương lai." : "";

  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: () => updateSchoolStudent(school.id, student.id, student.version ?? 0, {
      fullName: fullName.trim(),
      academicClassId: classId || undefined,
      birthday: birthDate !== student.birthDate ? birthDate : undefined,
      parentPhone: guardianPhone.trim(),
      status: suspended === wasSuspended ? undefined : suspended ? "INACTIVE" : "ACTIVE",
    }),
    onSuccess: async () => {
      const name = fullName.trim();
      if (suspended && !wasSuspended) {
        toast.success(`Đã tạm ngưng ${name}, chuyển xuống cuối danh sách.`, { action: { label: "Xem", onClick: onShowSuspended } });
      } else {
        toast.success(wasSuspended && !suspended ? `${name} đã học lại.` : `Đã lưu hồ sơ ${name}.`);
      }
      onSaved();
      await queryClient.invalidateQueries({ queryKey: schoolManagementQueryKeys.root(getDefaultTenantId(), getCurrentAccountId("lcms")) });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (nameError || phoneError || birthError) return;
    save.mutate();
  }

  return (
    <Box component="form" noValidate onSubmit={submit} sx={{ display: "flex", flex: 1, flexDirection: "column" }}>
      <Stack spacing={2}>
        <ErgTextField compact disabled helperText="Mã học sinh không đổi được." label="Mã học sinh" value={student.code} />
        <ErgTextField
          compact
          error={submitted && Boolean(nameError)}
          helperText={submitted ? nameError : ""}
          label="Họ và tên"
          onChange={(event) => setFullName(event.target.value)}
          required
          value={fullName}
        />
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "1fr 1fr" }}>
          <ErgTextField compact label="Lớp" onChange={(event) => setClassId(event.target.value)} select slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }} value={classId}>
            {school.classes.some((classroom) => classroom.id === classId) ? null : <MenuItem value={classId}>{student.className || "Chưa xếp lớp"}</MenuItem>}
            {school.classes.map((classroom) => <MenuItem key={classroom.id} value={classroom.id}>{classroom.name}</MenuItem>)}
          </ErgTextField>
          <ErgTextField
            compact
            error={submitted && Boolean(birthError)}
            helperText={submitted ? birthError : ""}
            label="Ngày sinh"
            onChange={(event) => setBirthDate(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            type="date"
            value={birthDate}
          />
        </Box>
        <ErgTextField
          compact
          error={submitted && Boolean(phoneError)}
          helperText={submitted ? phoneError : ""}
          label="Điện thoại phụ huynh"
          onChange={(event) => setGuardianPhone(event.target.value)}
          type="tel"
          value={guardianPhone}
        />
        {/* Waiting for approval, or left: decided with approve/reject and «Cho học lại» (Thiết lập trường), not here. */}
        {student.status === "pending" || student.status === "left" ? null : (
          <Box>
            <Typography id="student-status-label" sx={{ mb: 0.75 }} variant="subtitle2">Trạng thái</Typography>
            <ToggleButtonGroup
              aria-labelledby="student-status-label"
              color="primary"
              exclusive
              fullWidth
              onChange={(_, value: boolean | null) => { if (value !== null) setSuspended(value); }}
              size="small"
              value={suspended}
            >
              <ToggleButton value={false}>Đang học</ToggleButton>
              <ToggleButton value={true}>Tạm ngưng</ToggleButton>
            </ToggleButtonGroup>
          </Box>
        )}
        {suspended === wasSuspended ? null : (
          <Alert severity={suspended ? "warning" : "info"}>
            {suspended
              ? "Khi lưu, học sinh sẽ biến mất khỏi danh sách của giáo viên và không đăng nhập được. Hồ sơ, điểm và bài đã làm vẫn được giữ."
              : "Khi lưu, học sinh sẽ hiện lại trong danh sách của giáo viên và đăng nhập được bằng mật khẩu cũ."}
          </Alert>
        )}
      </Stack>
      <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "1fr 1fr", mt: "auto", pt: 3 }}>
        <ErgButton disabled={save.isPending} onClick={onCancel} variant="outlined">Hủy</ErgButton>
        <ErgButton loading={save.isPending} type="submit">Lưu thay đổi</ErgButton>
      </Box>
    </Box>
  );
}
