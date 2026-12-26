import { StudentProfileDetailDrawer } from "@/features/lms/classroom/components/student-profile-detail-drawer";
import { StudentAttendanceContextMenu } from "@/features/lms/components/student-attendance-context-menu";
import type { AttendanceSheetController } from "./use-attendance-sheet-controller";

export function AttendanceSheetOverlays({ controller }: { controller: AttendanceSheetController }) {
  const selectedStudent = controller.selectedStudent;
  return (
    <>
      <StudentAttendanceContextMenu menu={controller.contextMenu} onClose={() => controller.setContextMenu(null)} onOpenProfile={controller.openStudentDetail} />
      {selectedStudent ? <StudentProfileDetailDrawer onClose={() => controller.setSelectedStudentId(null)} student={selectedStudent} /> : null}
    </>
  );
}
