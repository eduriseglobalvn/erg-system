import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import FileUploadRoundedIcon from "@mui/icons-material/FileUploadRounded";
import { useLocation } from "@tanstack/react-router";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolPage } from "@/features/lcms/school-management/components/school-page";
import { SchoolStudentDirectory } from "@/features/lcms/school-management/components/students/school-student-directory";
import { StudentImportDialog } from "@/features/lcms/school-management/components/student-import-dialog";
import { useSchoolActions } from "@/features/lcms/school-management/hooks/use-school-actions";
import { useStudentAccountsDownload } from "@/features/lcms/school-management/hooks/use-student-accounts-download";
import { useStudentImportWithAccounts } from "@/features/lcms/school-management/hooks/use-student-import-with-accounts";
import { SchoolPicker } from "@/features/lcms/school-management/monitoring/school-picker";
import { isWorkingSchool } from "@/features/lcms/school-management/types/school-management-types";

export default function SchoolStudentsScreen() {
  const { canManageStudents } = useSchoolActions();
  const { schools, selectedSchool, selectSchool } = useSchoolManagementContext();
  const { credentialsDialog, importStudents } = useStudentImportWithAccounts();
  // Links from the admin home: "?import=1" opens the import dialog at once, "?status=unplaced" presets the list filter; "?status=at-risk" comes from "Giám sát đào tạo".
  const linked = new URLSearchParams(useLocation({ select: (location) => location.searchStr }));
  const status = linked.get("status");
  const [importOpen, setImportOpen] = useState(linked.get("import") === "1");
  const { downloadAccounts, exporting } = useStudentAccountsDownload(selectedSchool?.id);

  if (!selectedSchool) return null;

  return (
    <SchoolPage
      actions={(
        <>
          <SchoolPicker onChange={(next) => { if (next) selectSchool(next); }} schools={schools.filter((school) => isWorkingSchool(school) || school.id === selectedSchool.id)} value={selectedSchool.id} withAll={false} />
          {canManageStudents ? (
            <>
              <ErgButton loading={exporting} onClick={() => void downloadAccounts()} startIcon={<FileDownloadRoundedIcon />} variant="outlined">Tải tài khoản</ErgButton>
              <ErgButton onClick={() => setImportOpen(true)} startIcon={<FileUploadRoundedIcon />} variant="contained">Nhập học sinh</ErgButton>
            </>
          ) : null}
        </>
      )}
      facts={`${selectedSchool.name} · ${selectedSchool.classes.length} lớp`}
      section="/schools/students"
      title="Người học"
    >
      <SchoolStudentDirectory initialStatus={status === "unplaced" || status === "at-risk" ? status : undefined} key={selectedSchool.id} school={selectedSchool} />
      {importOpen && canManageStudents ? <StudentImportDialog onClose={() => setImportOpen(false)} onImport={async (rows) => { await importStudents(rows); }} school={selectedSchool} /> : null}
      {credentialsDialog}
    </SchoolPage>
  );
}
