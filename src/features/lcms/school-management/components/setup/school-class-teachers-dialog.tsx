import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ErgButton, ErgDialog, ErgTextField } from "@/components/erg-mui";
import type { SchoolClassTeachers } from "@/features/lcms/school-management/api/school-management-api";
import { useSchoolClassTeachers } from "@/features/lcms/school-management/hooks/use-school-class-teachers";
import type { SchoolClass } from "@/features/lcms/school-management/types/school-management-types";

type Candidate = SchoolClassTeachers["candidates"][number];

/**
 * "Gán lớp phụ trách": pick a teacher, tick the classes they are in charge of; saving replaces that teacher's classes in this school.
 * schoolPicker: a school field above the teacher (the teacher list page); the school is then switched by the caller.
 */
export function SchoolClassTeachersDialog({ classes, initialTeacherId, onClose, schoolId, schoolPicker }: { classes: SchoolClass[]; initialTeacherId?: string; onClose: () => void; schoolId: string; schoolPicker?: ReactNode }) {
  const { query, save } = useSchoolClassTeachers(schoolId, true);
  const [teacherId, setTeacherId] = useState<string | null>(initialTeacherId ?? null);
  // null = the classes the teacher already has in this school (they load after the dialog opens)
  const [picked, setPicked] = useState<string[] | null>(null);
  const [seenSchoolId, setSeenSchoolId] = useState(schoolId);
  if (seenSchoolId !== schoolId) {
    setSeenSchoolId(schoolId);
    setPicked(null);
  }
  const assignments = query.data?.assignments ?? [];
  const teacher = query.data?.candidates.find((candidate) => candidate.id === teacherId) ?? null;
  const classIds = picked ?? (teacher ? assignments.filter((item) => item.teacherUserId === teacher.id).map((item) => item.classId) : []);
  const teacherSchools = query.data?.teacherSchools ?? [];
  /** "THCS A (6A, 7A) · THCS B (9A1)": every school this teacher is in charge of. */
  const schoolsOf = (teacherId: string) => teacherSchools.filter((item) => item.teacherUserId === teacherId)
    .map((item) => `${item.schoolName} (${item.classNames.join(", ")})`).join(" · ");
  // Before a teacher is picked: with the school picker (teacher list page) every teacher and their schools;
  // opened inside one school, only that school's teachers and their classes there.
  const inCharge = schoolPicker
    ? (query.data?.candidates ?? []).filter((candidate) => teacherSchools.some((item) => item.teacherUserId === candidate.id)).map((candidate) => ({ id: candidate.id, name: candidate.fullName, text: schoolsOf(candidate.id) }))
    : [...new Map(assignments.map((item) => [item.teacherUserId, item.teacherName]))].map(([id, name]) => ({
      id, name, text: classes.filter((classroom) => assignments.some((item) => item.teacherUserId === id && item.classId === classroom.id)).map((classroom) => classroom.name).join(", "),
    }));
  const grades = [...new Set(classes.map((classroom) => classroom.grade))];

  function pickTeacher(next: Candidate | null) {
    setTeacherId(next?.id ?? null);
    setPicked(null);
  }

  function toggle(classId: string) {
    setPicked(classIds.includes(classId) ? classIds.filter((id) => id !== classId) : [...classIds, classId]);
  }

  async function handleSave() {
    if (!teacher) return;
    // A failed save is reported by the global mutation toast; the dialog stays open for another try.
    await save.mutateAsync({ teacherUserId: teacher.id, classIds });
    toast.success(`Đã lưu ${classIds.length} lớp phụ trách của ${teacher.fullName}`);
    onClose();
  }

  return (
    <ErgDialog
      actions={<>
        <ErgButton onClick={onClose} variant="text">Hủy</ErgButton>
        <ErgButton disabled={!teacher} loading={save.isPending} onClick={() => void handleSave()}>Lưu</ErgButton>
      </>}
      description="Giáo viên sẽ thấy trường và các lớp được chọn trong cổng giáo viên, không cần thời khóa biểu."
      onClose={onClose}
      open
      title="Gán lớp phụ trách"
    >
      <Stack spacing={2.5}>
        {schoolPicker}
        <Autocomplete<Candidate>
          getOptionKey={(option) => option.id}
          getOptionLabel={(option) => option.fullName}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          loading={query.isPending}
          loadingText="Đang tải…"
          noOptionsText="Không tìm thấy giáo viên"
          onChange={(_event, next) => pickTeacher(next)}
          options={query.data?.candidates ?? []}
          renderInput={(params) => <ErgTextField {...params} label="Giáo viên" placeholder="Tìm theo tên" />}
          renderOption={({ key, ...props }, option) => (
            <Box component="li" key={key} {...props}>
              <Box>
                <Typography variant="body2">{option.fullName}</Typography>
                {option.email ? <Typography color="text.secondary" variant="caption">{option.email}</Typography> : null}
              </Box>
            </Box>
          )}
          value={teacher}
        />
        {teacher ? <Typography color="text.secondary" variant="body2">{schoolsOf(teacher.id) ? `Đang phụ trách: ${schoolsOf(teacher.id)}` : "Chưa phụ trách trường nào."}</Typography> : null}
        {teacher ? grades.map((grade) => (
          <Box key={grade}>
            <Typography color="text.secondary" variant="subtitle2">{grade ? `Khối ${grade}` : "Chưa gán khối"}</Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2 }}>
              {classes.filter((classroom) => classroom.grade === grade).map((classroom) => (
                <FormControlLabel
                  control={<Checkbox checked={classIds.includes(classroom.id)} onChange={() => toggle(classroom.id)} />}
                  key={classroom.id}
                  label={classroom.name}
                />
              ))}
            </Box>
          </Box>
        )) : (
          <Box>
            <Typography color="text.secondary" variant="body2">Chọn giáo viên để gán lớp.</Typography>
            {inCharge.length ? (
              <Box aria-label={schoolPicker ? "Trường mỗi giáo viên phụ trách" : "Giáo viên phụ trách của trường"} component="ul" sx={{ m: 0, mt: 1.5, pl: 2.5 }}>
                {inCharge.map((item) => (
                  <Typography component="li" key={item.id} variant="body2"><strong>{item.name}</strong>: {item.text}</Typography>
                ))}
              </Box>
            ) : null}
          </Box>
        )}
      </Stack>
    </ErgDialog>
  );
}
