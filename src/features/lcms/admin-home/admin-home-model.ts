import type { EmployeeItem } from "@/lib/api/models/employee-management";
import type { SchoolOverview } from "@/features/lcms/school-management/api/school-management-api";
import { isWorkingSchool, type PartnerSchool } from "@/features/lcms/school-management/types/school-management-types";

export type AdminHomeTask = {
  id: string;
  title: string;
  detail: string;
  /** Admin-relative path with its query, e.g. "/schools/students?schoolId=…&status=unplaced". */
  path: string;
  /** Screen and button that fix it, as the access catalog names them. */
  button: readonly [screen: string, button: string];
  tone: "error" | "warning" | "info";
};

export type AdminHomeSchoolRow = {
  id: string;
  name: string;
  status: PartnerSchool["status"];
  studentCount: number;
  classCount: number;
  /** Share of learners with at least one subject, null when the school's detail has not loaded. */
  placedRate: number | null;
};

export type AdminHomeSummary = {
  schoolCount: number;
  activeSchoolCount: number;
  studentCount: number;
  classCount: number;
  placedStudents: number;
  staffCount: number | null;
  staffNeverSignedIn: number | null;
  schools: AdminHomeSchoolRow[];
  tasks: AdminHomeTask[];
};

const hasTeacher = (name: string) => Boolean(name.trim()) && name.trim() !== "Chưa phân công";

/**
 * The admin home from real records only: the school directory, each school's overview
 * (classes and learners) when loaded, and the staff list. Tasks are the gaps those records show.
 */
/** Whole percent, rounded down: 2512/2514 reads 99%, and 100% only when nothing is missing. */
export function wholePercent(part: number, total: number) {
  return total > 0 ? Math.floor((part / total) * 100) : 0;
}

export function buildAdminHomeSummary(
  directory: PartnerSchool[],
  overviews: SchoolOverview[],
  staff: { users: EmployeeItem[]; total: number } | null,
): AdminHomeSummary {
  const details = new Map(overviews.map((school) => [school.id, school]));
  const schools = directory.filter(isWorkingSchool).map((school): AdminHomeSchoolRow => {
    const detail = details.get(school.id);
    const studentCount = detail?.studentCount ?? school.studentCount ?? 0;
    const placed = detail?.assignedStudentCount ?? null;
    return {
      id: school.id,
      name: school.name,
      status: school.status,
      studentCount,
      classCount: detail?.classes.length ?? school.classCount ?? 0,
      placedRate: placed === null || studentCount === 0 ? null : placed / studentCount,
    };
  });

  const staffNeverSignedIn = staff ? staff.users.filter((person) => person.status === "ACTIVE" && !person.last_login_at).length : null;

  // One task per school, so each opens that school with the matching filter instead of whichever school is the default.
  const tasks: AdminHomeTask[] = [];
  for (const school of schools) {
    const at = `?schoolId=${encodeURIComponent(school.id)}`;
    if (school.studentCount === 0) {
      tasks.push({ id: `empty-${school.id}`, title: `${school.name} chưa có học sinh`, detail: "Nhập danh sách học sinh để bắt đầu xếp lớp.", path: `/schools/students${at}&import=1`, button: ["admin.students", "manage"], tone: "warning" });
    }
    const detail = details.get(school.id);
    const unplaced = detail ? detail.studentCount - detail.assignedStudentCount : 0;
    if (unplaced > 0) {
      tasks.push({ id: `unplaced-${school.id}`, title: `${unplaced} học sinh chưa được xếp môn`, detail: `${school.name}. Học sinh chưa có môn sẽ không nhận được bài tập.`, path: `/schools/students${at}&status=unplaced`, button: ["admin.students", "transfer"], tone: "error" });
    }
    const noTeacher = detail?.classes.filter((item) => !hasTeacher(item.homeroomTeacher)).length ?? 0;
    if (noTeacher > 0) {
      tasks.push({ id: `no-teacher-${school.id}`, title: `${noTeacher} lớp chưa phân công giáo viên`, detail: `${school.name}. Giáo viên chỉ thấy lớp đã được phân công.`, path: `/schools/class-teachers${at}`, button: ["admin.class_teachers", "assign"], tone: "warning" });
    }
  }
  if (staffNeverSignedIn) {
    tasks.push({ id: "staff-idle", title: `${staffNeverSignedIn} tài khoản chưa đăng nhập lần nào`, detail: "Kiểm tra email kích hoạt hoặc đặt lại mật khẩu.", path: "/employees", button: ["admin.employees", "manage"], tone: "info" });
  }

  return {
    schoolCount: schools.length,
    activeSchoolCount: schools.filter((school) => school.status === "active").length,
    studentCount: schools.reduce((sum, school) => sum + school.studentCount, 0),
    classCount: schools.reduce((sum, school) => sum + school.classCount, 0),
    placedStudents: schools.reduce((sum, school) => sum + (details.get(school.id)?.assignedStudentCount ?? 0), 0),
    staffCount: staff ? staff.total : null,
    staffNeverSignedIn,
    schools,
    tasks,
  };
}
