import { useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { readPreviewStudentState } from "@/platform/auth/api/auth-token-storage";
import { exitPreviewStudent, startPreviewStudent } from "@/platform/auth/api/preview-student-session";
import { studentPath, teacherPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Shown while staff use a class's "Học sinh thử" account; `inset` makes it a rounded card inside the phone scroll area. */
export function StudentPreviewBanner({ inset = false }: { inset?: boolean }) {
  const [preview] = useState(readPreviewStudentState);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  // An administrator inside a real student's account has a banner of its own (EnteredAccountBanner).
  if (!preview || preview.entered) return null;

  const reset = () => {
    setResetting(true);
    startPreviewStudent(preview.classId, preview.label, true).catch(() => setResetting(false));
  };

  return (
    <Alert severity="info" sx={inset ? { borderRadius: `${t.radius.card}px`, mb: 2 } : { borderRadius: 0 }}>
      Đang xem bằng tài khoản Học sinh thử – lớp {preview.label}. Học sinh thử không tính vào sĩ số, số đã nộp, rank hay thống kê.
      <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1, mt: 1 }}>
        <Button variant="outlined" size="small" onClick={() => setConfirmReset(true)}>Làm lại từ đầu</Button>
        <Button variant="text" size="small" onClick={() => exitPreviewStudent(studentPath("/"))}>Đổi lớp</Button>
        <Button variant="text" size="small" onClick={() => exitPreviewStudent(teacherPath("/"))}>Về trang giáo viên</Button>
      </Stack>
      <ErgConfirmDialog
        confirmLabel="Làm lại từ đầu"
        description="Bắt đầu lại bằng một Học sinh thử mới. Bài làm, điểm và tiến độ cũ của Học sinh thử sẽ không còn hiện."
        loading={resetting}
        onCancel={() => setConfirmReset(false)}
        onConfirm={reset}
        open={confirmReset}
        title="Làm lại từ đầu?"
      />
    </Alert>
  );
}
