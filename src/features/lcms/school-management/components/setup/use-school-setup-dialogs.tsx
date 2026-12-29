import { useState } from "react";

import { ClassImportDialog } from "@/features/lcms/school-management/components/class-import-dialog";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolClassTeachersDialog } from "@/features/lcms/school-management/components/setup/school-class-teachers-dialog";
import { StudentImportDialog } from "@/features/lcms/school-management/components/student-import-dialog";
import { useStudentImportWithAccounts } from "@/features/lcms/school-management/hooks/use-student-import-with-accounts";
import type { SchoolClass, StudentImportRow } from "@/features/lcms/school-management/types/school-management-types";
import { schoolTypeMeta, schoolTypeUsesGrades } from "@/features/lcms/school-management/types/school-type-config";

export type SchoolSetupDialog = { kind: "classes" | "students" } | { kind: "teachers"; teacherId?: string };

/** The dialogs that the page header, the to-do list and the tabs all open. */
export function useSchoolSetupDialogs(goToStudents: () => void) {
  const { addClasses, selectedSchool: school } = useSchoolManagementContext();
  const [open, setOpen] = useState<SchoolSetupDialog | null>(null);
  // The students tab opens only after the new logins were seen: leaving at once would close their dialog.
  const { credentialsDialog, importStudents } = useStudentImportWithAccounts(goToStudents);
  const close = () => setOpen(null);

  async function importClasses(classes: Array<Omit<SchoolClass, "homeroomTeacher" | "id">>, students?: StudentImportRow[]) {
    // With students, the new classes go in the same request: a failed import leaves no classes behind.
    if (!students?.length) {
      if (classes.length > 0) await addClasses(classes);
      return;
    }
    const classIds = new Map(school?.classes.filter((item) => item.name).map((item) => [item.name.trim().toLowerCase(), item.id]));
    if (!(await importStudents(students, (row) => classIds.get(row.className.trim().toLowerCase()), classes))) goToStudents();
  }

  const dialogs = school ? (
    <>
      {open?.kind === "classes" ? (
        <ClassImportDialog
          classLabel={schoolTypeMeta[school.schoolType].classLabel}
          existingClassNames={school.classes.map((item) => item.name)}
          grades={school.grades}
          onClose={close}
          onImport={importClasses}
          usesGrades={schoolTypeUsesGrades(school.schoolType)}
        />
      ) : null}
      {open?.kind === "students" ? <StudentImportDialog onClose={close} onImport={async (rows) => { await importStudents(rows); }} school={school} /> : null}
      {open?.kind === "teachers" ? <SchoolClassTeachersDialog classes={school.classes} initialTeacherId={open.teacherId} onClose={close} schoolId={school.id} /> : null}
      {credentialsDialog}
    </>
  ) : null;

  return { dialogs, openDialog: setOpen };
}
