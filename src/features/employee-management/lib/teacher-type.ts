import type { TeacherType } from "@/features/employee-management/types/employee-management";

export const TEACHER_ROLE = "lms.instructor";

export const TEACHER_TYPES: readonly { value: TeacherType; label: string }[] = [
  { value: "REGULAR", label: "Chính thức" },
  { value: "VISITING", label: "Thỉnh giảng" },
];
