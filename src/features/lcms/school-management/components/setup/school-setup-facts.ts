import { formatDateVi } from "@/domain/formatters/format-date";
import { type classCoverage, shortClassList } from "@/features/lcms/school-management/components/setup/school-class-coverage";
import type { SetupCheck, SetupFact, SetupTodo } from "@/features/lcms/school-management/components/setup/school-setup-overview";
import { SCHOOL_TEACHERS_STEP, type SchoolSetupSection } from "@/features/lcms/school-management/components/setup/school-setup-sections";
import type { SchoolSetupDialog } from "@/features/lcms/school-management/components/setup/use-school-setup-dialogs";
import { schoolStatusMeta } from "@/features/lcms/school-management/components/school-status";
import type { useSchoolActions } from "@/features/lcms/school-management/hooks/use-school-actions";
import type { PartnerSchool } from "@/features/lcms/school-management/types/school-management-types";
import { schoolTypeMeta } from "@/features/lcms/school-management/types/school-type-config";

const STEP = { classes: 2, information: 0, students: 3, subjects: 4, year: 1 };

/** Everything the overview tab says about a school: its size, what is left to do, how complete the setup is. */
export function schoolSetupOverview({ actions, coverage, listed, open, openDialog, openSchedule, school, sections, waiting }: {
  /** What the caller may change: a to-do they cannot do is not listed. */
  actions: ReturnType<typeof useSchoolActions>;
  /** null when the caller may not read who teaches here. */
  coverage: ReturnType<typeof classCoverage> | null;
  /** The school's row of the school list: only that one knows how many classes have a timetable. */
  listed?: PartnerSchool;
  open: (step: number, status?: string) => void;
  openDialog: (dialog: SchoolSetupDialog) => void;
  openSchedule?: () => void;
  school: PartnerSchool;
  sections: SchoolSetupSection[];
  /** Students a teacher reported as gone, waiting for the office. */
  waiting: number;
}): { checks: SetupCheck[]; facts: SetupFact[]; line: string; todos: SetupTodo[] } {
  const meta = schoolTypeMeta[school.schoolType];
  const learner = meta.learnerLabel.toLowerCase();
  const classCount = school.classes.length;
  const studentCount = school.studentCount ?? 0;
  const placed = school.studentStats?.assigned;
  const unplaced = placed === undefined ? 0 : Math.max(0, (school.studentStats?.total ?? 0) - placed);
  const missing = coverage?.withoutTeacher ?? [];
  const listedClasses = listed?.classCount ?? 0;
  const scheduled = listed?.scheduledClassCount;
  const unscheduled = scheduled === undefined ? 0 : Math.max(0, listedClasses - scheduled);
  const sectionOf = (step: number) => sections.find((section) => section.step === step);
  const year = (school.academicYears ?? []).find((item) => item.status.toUpperCase() === "CURRENT");
  const count = (value: number) => value.toLocaleString("vi-VN");

  const facts: SetupFact[] = [
    { label: meta.classLabel, note: coverage && classCount ? `${classCount - missing.length} lớp có giáo viên` : sectionOf(STEP.classes)?.summary ?? "", value: count(classCount) },
    { label: meta.learnerLabel, note: placed === undefined ? "" : `${count(placed)} đã xếp môn`, value: count(studentCount) },
    ...(coverage ? [{ label: "Giáo viên", note: "đang phụ trách", value: count(coverage.teachers.length) }] : []),
    { label: meta.subjectLabel, note: school.subjects.slice(0, 2).map((subject) => subject.name).join(", ") || "Chưa đăng ký", value: count(school.subjects.length) },
    { label: "Năm học", note: year?.endsOn ? `đến ${formatDateVi(year.endsOn)}` : year ? "hiện hành" : "Chưa có", value: year ? `${String(year.startYear).slice(-2)}–${String(year.endYear).slice(-2)}` : "–" },
  ];

  const todos: SetupTodo[] = [];
  const todo = (key: string, title: string, action: string, onClick: () => void, note?: string) => todos.push({ action, key, note, onClick, title });
  if (!year && actions.canUpdate) todo("year", "Chưa có năm học hiện hành", "Tạo năm học", () => open(STEP.year));
  if (!classCount && actions.canManageClasses) todo("classes", `Chưa có ${meta.classLabel.toLowerCase()}`, "Thêm lớp", () => openDialog({ kind: "classes" }));
  else if (classCount && actions.canManageClasses && !sectionOf(STEP.classes)?.done) todo("grades", "Có lớp chưa gán khối", "Gán khối", () => open(STEP.classes));
  if (classCount && !studentCount && actions.canManageStudents) todo("students", `Chưa có ${learner}`, "Nhập", () => openDialog({ kind: "students" }));
  if (waiting && actions.canManageStudents) todo("waiting", `${count(waiting)} ${learner} chờ duyệt nghỉ`, "Duyệt", () => open(STEP.students, "withdrawal"));
  if (missing.length && actions.canAssignTeachers) todo("teachers", `${missing.length} lớp chưa có giáo viên`, "Phân công", () => openDialog({ kind: "teachers" }), shortClassList(missing));
  if (unscheduled) todo("schedule", `${unscheduled} lớp chưa xếp lịch`, openSchedule ? "Xếp lịch" : "Xem lớp", openSchedule ?? (() => open(STEP.classes)));
  if (classCount && !school.subjects.length && actions.canUpdate) todo("subjects", `Chưa đăng ký ${meta.subjectLabel.toLowerCase()}`, "Thêm", () => open(STEP.subjects));
  else if (unplaced) todo("unplaced", `${count(unplaced)} ${learner} chưa xếp môn`, "Xem", () => open(STEP.students, "unplaced"));

  const part = (label: string, have: number, all: number, step: number): SetupCheck => ({ done: all > 0 && have >= all, label, onClick: () => open(step), value: `${count(have)}/${count(all)}` });
  const whole = (label: string, step: number): SetupCheck => {
    const done = Boolean(sectionOf(step)?.done);
    return { done, label, onClick: () => open(step), value: done ? "Đủ" : "Thiếu" };
  };
  const checks = [
    whole("Thông tin trường", STEP.information),
    whole("Năm học", STEP.year),
    ...(coverage ? [part("Lớp có giáo viên", classCount - missing.length, classCount, SCHOOL_TEACHERS_STEP)] : []),
    ...(scheduled === undefined ? [] : [part("Lớp có lịch dạy", Math.min(scheduled, listedClasses), listedClasses, STEP.classes)]),
    ...(placed === undefined ? [] : [part(`${meta.learnerLabel} đã xếp môn`, placed, school.studentStats?.total ?? 0, STEP.students)]),
    whole(meta.subjectLabel, STEP.subjects),
  ];

  const line = [schoolStatusMeta[school.status].label, meta.shortLabel, school.district, `${count(classCount)} lớp`, `${count(studentCount)} ${learner}`].filter(Boolean).join(" · ");
  return { checks, facts, line, todos };
}
