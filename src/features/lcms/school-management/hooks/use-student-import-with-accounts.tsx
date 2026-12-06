import { useState } from "react";
import { getStudentDefaultPassword } from "@/features/lcms/school-management/api/school-management-api";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { StudentCredentialsDialog, type StudentCredentialsResult } from "@/features/lcms/school-management/components/setup/student-credentials-dialog";
import type { SchoolClass, StudentImportRow } from "@/features/lcms/school-management/types/school-management-types";
import { buildStudentLogins } from "@/features/lcms/school-management/utils/student-account-credentials";

/**
 * Every student import creates the logins too (active, learner role, no onboarding). Students imported without one
 * could not sign in and showed "Chưa có tài khoản" to their teacher (19/11/2026: 655 students). Re-importing the same
 * sheet gives a login to every student that still has none; the ones that have one are left as they are.
 */
export function useStudentImportWithAccounts(onCredentialsClose?: () => void) {
  const { addStudents, selectedSchool } = useSchoolManagementContext();
  const [credentials, setCredentials] = useState<StudentCredentialsResult | null>(null);

  /** Returns true when the credentials dialog opened (some logins were created now). */
  async function importStudents(rows: StudentImportRow[], classIdOf?: (row: StudentImportRow) => string | undefined, newClasses: Array<Omit<SchoolClass, "id" | "homeroomTeacher">> = []) {
    if (!selectedSchool || rows.length === 0) return false;
    const logins = buildStudentLogins(rows, selectedSchool.name);
    // A student already on the roster keeps the account it has: the backend returns it untouched (replayed), so no password is shown for it (BUG-X-004).
    const saved = await addStudents(
      rows.map((row, index) => ({
        // Blank code: the backend issues one (HS-XXXXXX) and recognises a returning child by name + birthday.
        code: row.code,
        fullName: row.fullName,
        birthDate: row.birthDate,
        grade: row.grade,
        className: row.className,
        ...(classIdOf ? { academicClassId: classIdOf(row) } : {}),
        guardianPhone: row.guardianPhone,
        subjectIds: [],
        status: "studying" as const,
        account: logins[index],
      })),
      newClasses,
    );
    // Only logins the backend confirms (same username, linked account) were created now; the rest already had one.
    // saved is in row order; the backend may number a login that another school already uses (BUG-A-003), so its username is the one shown.
    const created = logins.map((login, index) => {
      const item = saved[index];
      return login && item?.authUserId && item.username && !item.replayed ? item.username : null;
    });
    if (!created.some(Boolean)) return false;
    // The backend stored its default password, not the placeholder sent with the login. The import is already done,
    // so a failed read must not report it as failed: the list can be downloaded again from the students page.
    const password = (await getStudentDefaultPassword(selectedSchool.id).catch(() => null)) ?? "";
    const sheetOrder = created.map((username) => (username ? { username, password } : null));
    const issued = rows.flatMap((row, index) => {
      const login = sheetOrder[index];
      return login ? [{ code: saved[index].studentCode, fullName: row.fullName, className: row.className, ...login }] : [];
    });
    setCredentials({ rows: issued, sheetOrder, skipped: rows.length - issued.length });
    return true;
  }

  const credentialsDialog = credentials ? (
    <StudentCredentialsDialog
      onClose={() => {
        setCredentials(null);
        onCredentialsClose?.();
      }}
      result={credentials}
    />
  ) : null;

  return { credentialsDialog, importStudents };
}
