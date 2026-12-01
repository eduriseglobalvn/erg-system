import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import FileUploadRoundedIcon from "@mui/icons-material/FileUploadRounded";
import Button from "@mui/material/Button";
import { useState } from "react";
import { toast } from "sonner";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { getSchoolStudentAccounts } from "@/features/lcms/school-management/api/school-management-api";
import { SchoolPageShell } from "@/features/lcms/school-management/components/school-page-shell";
import { SchoolStudentDirectoryWorkspace } from "@/features/lcms/school-management/components/students/school-student-directory-workspace";
import { StudentImportDialog } from "@/features/lcms/school-management/components/student-import-dialog";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { useStudentImportWithAccounts } from "@/features/lcms/school-management/hooks/use-student-import-with-accounts";
import { downloadCredentialsCsv } from "@/features/lcms/school-management/utils/student-account-credentials";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { alpha } from "@mui/material/styles";

export default function SchoolStudentsScreen() {
  const { selectedSchool } = useSchoolManagementContext();
  const { credentialsDialog, importStudents } = useStudentImportWithAccounts();
  const [importOpen, setImportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  if (!selectedSchool) return null;
  const schoolId = selectedSchool.id;

  async function downloadAccounts() {
    setExporting(true);
    try {
      const rows = await getSchoolStudentAccounts(schoolId);
      if (rows.length) downloadCredentialsCsv(rows);
      else toast.info("Trường chưa có học sinh nào có tài khoản.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không thể tải danh sách tài khoản");
    } finally {
      setExporting(false);
    }
  }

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
              boxShadow: `0 2px 8px ${alpha(ergEnterpriseTokens.color.primary, 0.28)}`,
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
                boxShadow: `0 4px 14px ${alpha(ergEnterpriseTokens.color.primary, 0.38)}`,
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
      <SchoolStudentDirectoryWorkspace school={selectedSchool} />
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
