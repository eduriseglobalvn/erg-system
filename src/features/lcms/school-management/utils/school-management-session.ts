import type { SchoolStudentAccountInput, SchoolStudentInput } from "@/features/lcms/school-management/api/school-management-api";
import type { PartnerSchool, SchoolStudent } from "@/features/lcms/school-management/types/school-management-types";
import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";

// The sidebar links carry no ?schoolId, so the school picked last is kept for this tab and account
// and "Người học" → "Bảng điểm lớp" stays on the same school.
const lastSchoolKey = () => `erg.lcms.last-school:${getCurrentAccountId("lcms")}`;
export function readLastSchool() {
  try { return window.sessionStorage.getItem(lastSchoolKey()) ?? ""; } catch { return ""; }
}
export function writeLastSchool(schoolId: string) {
  if (!schoolId) return;
  try { window.sessionStorage.setItem(lastSchoolKey(), schoolId); } catch { /* storage blocked: the school just is not remembered */ }
}

export function toStudentInput(row: Omit<SchoolStudent, "id">, school: PartnerSchool | null): SchoolStudentInput | SchoolStudentAccountInput {
  const classroom = school?.classes.find((item) => item.name.trim().toLocaleLowerCase() === row.className.trim().toLocaleLowerCase());
  return {
    studentCode: row.code.trim(),
    fullName: row.fullName.trim(),
    academicClassId: row.academicClassId || classroom?.id || undefined,
    birthday: row.birthDate || undefined,
    parentPhone: row.guardianPhone || undefined,
    status: row.status === "studying" ? "ACTIVE" : row.status === "at-risk" ? "AT_RISK" : "INACTIVE",
    ...(row.account ? { username: row.account.username, password: row.account.password } : {}),
  };
}
