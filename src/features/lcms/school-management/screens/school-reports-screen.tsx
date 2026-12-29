import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import { SchoolPageShell } from "@/features/lcms/school-management/components/school-page-shell";
import { SchoolPageAction } from "@/features/lcms/school-management/components/school-page-toolbar";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { downloadSchoolSummary, SchoolAnalyticsWorkspace } from "@/features/lcms/school-management/components/school-analytics-workspace";

export default function SchoolReportsScreen() {
  const { selectedSchool } = useSchoolManagementContext();
  if (!selectedSchool) return null;
  return (
    <SchoolPageShell
      action={<SchoolPageAction onClick={() => downloadSchoolSummary(selectedSchool)} startIcon={<FileDownloadRoundedIcon />}>Xuất tóm tắt CSV</SchoolPageAction>}
      section="/schools/reports"
      title="Giám sát đào tạo"
    >
      <SchoolAnalyticsWorkspace school={selectedSchool} />
    </SchoolPageShell>
  );
}
