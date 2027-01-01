import { useMyAccess } from "@/platform/auth/access/my-access";

/** Which write buttons of the school pages the signed-in person sees. The API checks every call again. */
export function useSchoolActions() {
  const { canButton } = useMyAccess();
  return {
    canArchive: canButton("admin.schools", "archive"),
    canAssignTeachers: canButton("admin.class_teachers", "assign"),
    canCreate: canButton("admin.schools", "create"),
    canEditSchedule: canButton("admin.schedule", "edit"),
    canManageClasses: canButton("admin.schools", "classes"),
    canManageStudents: canButton("admin.students", "manage"),
    canTransfer: canButton("admin.students", "transfer"),
    canUpdate: canButton("admin.schools", "update"),
  };
}
