import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import FileUploadRoundedIcon from "@mui/icons-material/FileUploadRounded";
import { useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { SchoolPageShell } from "@/features/lcms/school-management/components/school-page-shell";
import { SchoolPageAction } from "@/features/lcms/school-management/components/school-page-toolbar";
import { SchoolStudentDirectoryWorkspace } from "@/features/lcms/school-management/components/students/school-student-directory-workspace";
import { StudentImportDialog } from "@/features/lcms/school-management/components/student-import-dialog";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { useStudentAccountsDownload } from "@/features/lcms/school-management/hooks/use-student-accounts-download";
import { useStudentImportWithAccounts } from "@/features/lcms/school-management/hooks/use-student-import-with-accounts";

export default function SchoolStudentsScreen() {
  const { selectedSchool } = useSchoolManagementContext();
  const { credentialsDialog, importStudents } = useStudentImportWithAccounts();
  // Links from the admin home: "?import=1" opens the import dialog at once, "?status=unplaced" presets the list filter; "?status=at-risk" comes from "Giám sát đào tạo".
  const linked = new URLSearchParams(useLocation({ select: (location) => location.searchStr }));
  const status = linked.get("status");
  const [importOpen, setImportOpen] = useState(linked.get("import") === "1");
  const { downloadAccounts, exporting } = useStudentAccountsDownload(selectedSchool?.id);

  if (!selectedSchool) return null;

  return (
    <SchoolPageShell
      title="Người học"
      section="/schools/students"
      action={
        <>
          <SchoolPageAction loading={exporting} onClick={() => void downloadAccounts()} startIcon={<FileDownloadRoundedIcon />}>Tải danh sách tài khoản</SchoolPageAction>
          <ErgButton leadingIcon={<FileUploadRoundedIcon />} onClick={() => setImportOpen(true)} variant="contained">Nhập học sinh</ErgButton>
        </>
      }
    >
      <SchoolStudentDirectoryWorkspace initialStatus={status === "unplaced" || status === "at-risk" ? status : undefined} key={selectedSchool.id} school={selectedSchool} />
      {importOpen ? (
        <StudentImportDialog
          onClose={() => setImportOpen(false)}
          onImport={async (rows) => { await importStudents(rows); }}
          school={selectedSchool}
        />
      ) : null}
      {credentialsDialog}
    </SchoolPageShell>
  );
}
