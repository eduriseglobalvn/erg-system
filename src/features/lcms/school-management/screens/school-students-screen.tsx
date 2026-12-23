import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import FileUploadRoundedIcon from "@mui/icons-material/FileUploadRounded";
import Button from "@mui/material/Button";
import { useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { SchoolPageShell } from "@/features/lcms/school-management/components/school-page-shell";
import { SchoolStudentDirectoryWorkspace } from "@/features/lcms/school-management/components/students/school-student-directory-workspace";
import { StudentImportDialog } from "@/features/lcms/school-management/components/student-import-dialog";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { useStudentAccountsDownload } from "@/features/lcms/school-management/hooks/use-student-accounts-download";
import { useStudentImportWithAccounts } from "@/features/lcms/school-management/hooks/use-student-import-with-accounts";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { ergAlpha } from "@/themes/erg-color-schemes";

export default function SchoolStudentsScreen() {
  const { selectedSchool } = useSchoolManagementContext();
  const { credentialsDialog, importStudents } = useStudentImportWithAccounts();
  // Links from the admin home: "?import=1" opens the import dialog at once, "?status=unplaced" presets the list filter.
  const linked = new URLSearchParams(useLocation({ select: (location) => location.searchStr }));
  const [importOpen, setImportOpen] = useState(linked.get("import") === "1");
  const { downloadAccounts, exporting } = useStudentAccountsDownload(selectedSchool?.id);

  if (!selectedSchool) return null;

  return (
    <SchoolPageShell
      title="Người học theo trường, khối & lớp"
      description="Duyệt cơ cấu người học trực quan từ toàn trường xuống từng khối, lớp và hồ sơ cá nhân."
      action={
        <>
          <ErgButton
            leadingIcon={<FileDownloadRoundedIcon />}
            loading={exporting}
            onClick={() => void downloadAccounts()}
            variant="outlined"
          >
            Tải danh sách tài khoản
          </ErgButton>
          <Button
            onClick={() => setImportOpen(true)}
            startIcon={<FileUploadRoundedIcon sx={{ fontSize: 18 }} />}
            variant="contained"
            sx={{
              bgcolor: ergEnterpriseTokens.color.primary,
              borderRadius: "10px",
              boxShadow: `0 2px 8px ${ergAlpha(ergEnterpriseTokens.color.primary, 0.28)}`,
              color: "#FFFFFF",
              fontSize: "0.85rem",
              fontWeight: 600,
              letterSpacing: "-0.01em",
              px: 2,
              py: 0.85,
              textTransform: "none",
              transition: "all 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
              "&:hover": {
                bgcolor: ergEnterpriseTokens.color.primaryHover,
                boxShadow: `0 4px 14px ${ergAlpha(ergEnterpriseTokens.color.primary, 0.38)}`,
              },
              "&:active": {
                bgcolor: ergEnterpriseTokens.color.primaryHover,
                transform: "scale(0.985)",
              },
            }}
          >
            Nhập người học
          </Button>
        </>
      }
    >
      <SchoolStudentDirectoryWorkspace initialStatus={linked.get("status") === "unplaced" ? "unplaced" : undefined} school={selectedSchool} />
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
