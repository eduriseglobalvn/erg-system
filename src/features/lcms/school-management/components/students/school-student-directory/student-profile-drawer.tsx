import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import Typography from "@mui/material/Typography";
import { Fragment, useState } from "react";
import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { formatDateVi } from "@/domain/formatters/format-date";
import type { PartnerSchool, SchoolStudent } from "@/features/lcms/school-management/types/school-management-types";
import { SchoolStatusText } from "@/features/lcms/school-management/components/school-list-parts";
import { StudentEditForm } from "@/features/lcms/school-management/components/students/school-student-directory/student-edit-form";
import { studentStatusMeta } from "@/features/lcms/school-management/components/students/school-student-directory/student-directory-utils";
import { StudentPasswordResetFlow, type StudentPasswordResetTarget } from "@/features/lms/student-credentials/student-password-reset-flow";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export function StudentProfileDrawer({
  school,
  student,
  onClose,
  onShowSuspended,
}: {
  school: PartnerSchool;
  student: SchoolStudent | null;
  onClose: () => void;
  onShowSuspended: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = Boolean(student) && editingId === student?.id;
  const subjects = school.subjects.filter((subject) => student?.subjectIds.includes(subject.id));
  const meta = student ? studentStatusMeta[student.status] : null;
  // The roster rows carry the class name only; the reset endpoint needs the class id (as in the setup wizard's student step).
  const classId = student ? school.classes.find((classroom) => classroom.name === student.className)?.id ?? "" : "";
  const close = () => { setEditingId(null); onClose(); };
  const [resetTarget, setResetTarget] = useState<StudentPasswordResetTarget | null>(null);

  const missing = <Box component="span" sx={{ color: "text.secondary" }}>Chưa cập nhật</Box>;

  return (
    <Drawer anchor="right" onClose={close} open={Boolean(student)} slotProps={{ paper: { "aria-label": "Hồ sơ học sinh", sx: { width: { xs: "100%", sm: 420 } } } }}>
      {student && meta ? (
        <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100%", p: 3 }}>
          <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1, justifyContent: "space-between", mb: 2.5 }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography component="h2" variant="h3">{editing ? "Sửa hồ sơ học sinh" : student.fullName}</Typography>
              {editing ? null : <Box sx={{ mt: 0.5, typography: "body2" }}><SchoolStatusText tone={meta.tone}>{meta.label}</SchoolStatusText></Box>}
            </Box>
            <ErgIconButton label="Đóng hồ sơ" onClick={close} size="small"><CloseRoundedIcon fontSize="small" /></ErgIconButton>
          </Box>

          {editing ? (
            <StudentEditForm onCancel={() => setEditingId(null)} onSaved={close} onShowSuspended={onShowSuspended} school={school} student={student} />
          ) : (
            <>
              <Box component="dl" sx={{ display: "grid", gridTemplateColumns: "auto minmax(0, 1fr)", m: 0, typography: "body2", "& > *": { borderTop: `1px solid ${t.color.divider}`, m: 0, py: 1.25 }, "& > dt": { color: "text.secondary", pr: 2 } }}>
                {([
                  ["Mã học sinh", student.code || missing],
                  ["Lớp", [student.className || "Chưa xếp lớp", student.grade && `Khối ${student.grade}`].filter(Boolean).join(" · ")],
                  ["Trường", school.name],
                  ["Ngày sinh", formatDateVi(student.birthDate) || missing],
                  ["Điện thoại phụ huynh", student.guardianPhone ? <a href={`tel:${student.guardianPhone}`}>{student.guardianPhone}</a> : missing],
                  ["Môn đang học", subjects.length ? subjects.map((subject) => subject.name).join(", ") : <Box component="span" sx={{ color: "warning.dark" }}>Chưa xếp môn</Box>],
                ] as const).map(([label, value]) => <Fragment key={label}><dt>{label}</dt><dd>{value}</dd></Fragment>)}
              </Box>
              <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "1fr 1fr", mt: "auto", pt: 3 }}>
                <ErgButton disabled={!classId} onClick={() => setResetTarget({ classId, studentId: student.id, studentName: student.fullName })} variant="outlined">Cấp lại mật khẩu</ErgButton>
                <ErgButton onClick={() => setEditingId(student.id)} variant="contained">Sửa hồ sơ</ErgButton>
              </Box>
              {classId ? null : <Typography color="text.secondary" component="p" sx={{ mt: 0.75 }} variant="caption">Xếp lớp cho học sinh trước khi cấp lại mật khẩu.</Typography>}
            </>
          )}
        </Box>
      ) : null}
      <StudentPasswordResetFlow onClose={() => setResetTarget(null)} portal="lcms" target={resetTarget} />
    </Drawer>
  );
}
