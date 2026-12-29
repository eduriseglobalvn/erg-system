import { schoolTypeMeta, schoolTypeUsesGrades } from "@/features/lcms/school-management/types/school-type-config";
import type { PartnerSchool } from "@/features/lcms/school-management/types/school-management-types";

/** One part of a school's setup: a tab on the setup screen and a line on its overview. */
export type SchoolSetupSection = {
  /** Value of `?step=` that opens the section. */
  step: number;
  label: string;
  done: boolean;
  /** What is set up, or what is still missing when `done` is false. */
  summary: string;
  /** Number shown beside the tab label (classes, learners, subjects). */
  count?: number;
};

/** `?step=` of the teachers tab: who teaches here, not a part of the setup to complete. */
export const SCHOOL_TEACHERS_STEP = 6;

/** `?step=overview` opens the overview; so does the old sixth step ("Rà soát & hoàn tất", `?step=5`). */
export const SCHOOL_SETUP_OVERVIEW = "overview";

/** The sections in the order of the tabs; `step` keeps the numbers that older links use. */
export function schoolSetupSections(school: PartnerSchool): SchoolSetupSection[] {
  const meta = schoolTypeMeta[school.schoolType];
  const usesGrades = schoolTypeUsesGrades(school.schoolType);
  const classLabel = meta.classLabel.toLowerCase();
  const learnerLabel = meta.learnerLabel.toLowerCase();
  const subjectLabel = meta.subjectLabel.toLowerCase();
  const studentCount = school.studentCount ?? 0;
  const usedGrades = new Set(school.classes.map((classroom) => classroom.grade)).size;
  const structureReady = school.classes.length > 0 && (!usesGrades || school.classes.every((classroom) => school.grades.includes(classroom.grade)));
  const hasCurrentYear = (school.academicYears ?? []).some((year) => year.status.toUpperCase() === "CURRENT");

  const [information, year, structure, students, curriculum]: SchoolSetupSection[] = [
    {
      step: 0,
      label: "Thông tin",
      done: Boolean(school.name && school.id),
      summary: school.name ? [meta.label, school.address || school.district].filter(Boolean).join(" · ") : "Chưa có tên trường",
    },
    {
      step: 1,
      label: "Năm học",
      done: hasCurrentYear,
      summary: hasCurrentYear ? `Năm học ${school.academicYear}` : "Chưa có năm học hiện hành",
    },
    {
      step: 2,
      label: meta.classLabel,
      done: structureReady,
      summary: !school.classes.length
        ? `Chưa có ${classLabel}`
        : !structureReady
          ? `${school.classes.length} ${classLabel}, có lớp cần gán lại khối`
          : `${usesGrades ? `${usedGrades} khối · ` : ""}${school.classes.length} ${classLabel}`,
      count: school.classes.length,
    },
    {
      step: 3,
      label: meta.learnerLabel,
      done: studentCount > 0,
      summary: studentCount ? `${studentCount} ${learnerLabel}` : `Chưa có ${learnerLabel}`,
      count: studentCount,
    },
    {
      step: 4,
      label: meta.subjectLabel,
      done: school.subjects.length > 0,
      summary: school.subjects.length ? `${school.subjects.length} ${subjectLabel}` : `Chưa đăng ký ${subjectLabel}`,
      count: school.subjects.length,
    },
  ];
  return [structure, students, curriculum, year, information];
}
