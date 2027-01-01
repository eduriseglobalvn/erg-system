import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Fragment, useState } from "react";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import { formatDateVi } from "@/domain/formatters/format-date";
import { isAway, SchoolStudentRollActions } from "@/features/lcms/school-management/components/setup/school-student-roll-actions";
import { studentStatusMeta } from "@/features/lcms/school-management/components/students/school-student-directory/student-directory-utils";
import { StudentEditForm } from "@/features/lcms/school-management/components/students/school-student-directory/student-edit-form";
import { StudentProgress } from "@/features/lcms/school-management/components/students/school-student-directory/student-progress";
import { useSchoolActions } from "@/features/lcms/school-management/hooks/use-school-actions";
import type { PartnerSchool, SchoolStudent } from "@/features/lcms/school-management/types/school-management-types";
import { StudentPasswordResetFlow, type StudentPasswordResetTarget } from "@/features/lms/student-credentials/student-password-reset-flow";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** One student: results, contact, and what the office can do. Mount it with the student's id as key. */
export function StudentProfile({ onChanged, onClose, onShowSuspended, school, student }: {
  onChanged: () => Promise<unknown> | void;
  /** Only where the profile covers the list. */
  onClose?: () => void;
  onShowSuspended: () => void;
  school: PartnerSchool;
  student: SchoolStudent;
}) {
  const { canManageStudents } = useSchoolActions();
  const [editing, setEditing] = useState(false);
  const [resetTarget, setResetTarget] = useState<StudentPasswordResetTarget | null>(null);
  const subjects = school.subjects.filter((subject) => student.subjectIds.includes(subject.id));
  const meta = studentStatusMeta[student.status];
  // The roster rows can carry the class name only; the reset endpoint needs the class id.
  const classId = student.academicClassId || school.classes.find((classroom) => classroom.name === student.className)?.id || "";
  const missing = <Box component="span" sx={{ color: "text.secondary" }}>Chưa cập nhật</Box>;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
      <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1, justifyContent: "space-between" }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h2" variant="h4">{editing ? "Sửa hồ sơ học sinh" : student.fullName}</Typography>
          {editing ? null : <Box sx={{ color: "text.secondary", ...t.type.small }}>{[student.className || "Chưa xếp lớp", student.code].filter(Boolean).join(" · ")}</Box>}
        </Box>
        {editing ? null : <ErgStatusChip label={meta.label} tone={meta.tone} />}
        {onClose ? <ErgIconButton label="Đóng hồ sơ" onClick={onClose} size="small"><CloseRoundedIcon fontSize="small" /></ErgIconButton> : null}
      </Box>
      {editing ? (
        <StudentEditForm onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); onClose?.(); }} onShowSuspended={onShowSuspended} school={school} student={student} />
      ) : (
        <>
          <StudentProgress average={student.averageScore ?? null} classId={classId} studentId={student.id} />
          <Box component="dl" sx={{ display: "grid", gridTemplateColumns: "auto minmax(0, 1fr)", m: 0, ...t.type.small, "& > *": { borderTop: 1, borderColor: t.color.divider, m: 0, py: 1 }, "& > dt": { color: "text.secondary", pr: 2 }, "& > dd": { textAlign: "right" } }}>
            {([
              ["Môn đang học", subjects.length ? subjects.map((subject) => subject.name).join(", ") : <Box component="span" sx={{ color: t.statusTint.warning.color }}>Chưa xếp môn</Box>],
              ["Ngày sinh", formatDateVi(student.birthDate) || missing],
              ["Phụ huynh", student.guardianPhone ? <a href={`tel:${student.guardianPhone}`}>{student.guardianPhone}</a> : missing],
              ...(student.withdrawal ? [["Báo nghỉ", `${student.withdrawal.requestedBy || "Giáo viên"}, ${formatDateVi(student.withdrawal.requestedAt)}${student.withdrawal.reason ? `: ${student.withdrawal.reason}` : ""}`] as const] : []),
            ] as const).map(([label, value]) => <Fragment key={label}><dt>{label}</dt><dd>{value}</dd></Fragment>)}
          </Box>
          {canManageStudents ? <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            <ErgButton onClick={() => setEditing(true)} size="small" variant="outlined">Sửa hồ sơ</ErgButton>
            {isAway(student) ? null : <ErgButton disabled={!classId} onClick={() => setResetTarget({ classId, studentId: student.id, studentName: student.fullName })} size="small" variant="outlined">Cấp lại mật khẩu</ErgButton>}
            {school.permissions?.canManageClasses ? <SchoolStudentRollActions classId={classId} onChanged={onChanged} schoolId={school.id} student={student} /> : null}
          </Box> : null}
          {classId || !canManageStudents ? null : <Typography color="text.secondary" component="p" variant="caption">Xếp lớp cho học sinh trước khi cấp lại mật khẩu.</Typography>}
        </>
      )}
      <StudentPasswordResetFlow onClose={() => setResetTarget(null)} portal="lcms" target={resetTarget} />
    </Box>
  );
}
