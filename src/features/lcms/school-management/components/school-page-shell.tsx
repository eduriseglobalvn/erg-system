import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import type { ReactNode } from "react";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolPageToolbar } from "@/features/lcms/school-management/components/school-page-toolbar";
import { type SchoolSectionPath, SchoolSectionTabs } from "@/features/lcms/school-management/components/school-section-tabs";

/** One plain sheet: every block starts on the title's left edge, with no bands or card frames around the page. */
export function SchoolPageShell({ action, children, description, section, summary, title, unscoped = false }: {
  action?: ReactNode;
  children: ReactNode;
  description?: string;
  /** Set on the pages of the "Trường & lớp" menu: phones, which have no sidebar, switch between them with a tab row. */
  section?: SchoolSectionPath;
  /** Facts about what is on screen; replaces the description. */
  summary?: ReactNode;
  title: string;
  unscoped?: boolean;
}) {
  const { error, isLoading, refetch } = useSchoolManagementContext();

  // The bottom room on a laptop lets the last row and the pager scroll clear of the floating support button.
  return (
    <Box sx={{ bgcolor: "background.paper", minHeight: "100%", pb: { xs: 2, md: 12 }, pt: { xs: 2, md: 3 }, px: { xs: 2, md: 3.5 } }}>
      {section ? <Box sx={{ display: { md: "none" }, mb: 1.5 }}><SchoolSectionTabs value={section} /></Box> : null}
      <SchoolPageToolbar action={action} description={description} summary={summary} title={title} unscoped={unscoped} />
      {!unscoped && isLoading ? (
        <Box sx={{ display: "grid", gap: 2 }}>
          <Skeleton height={40} variant="rounded" />
          <Skeleton height={360} variant="rounded" />
        </Box>
      ) : !unscoped && error ? (
        <Alert action={<Button color="inherit" onClick={() => void refetch()} size="small" variant="text">Thử lại</Button>} severity="error">
          Không thể tải dữ liệu trường: {error instanceof Error ? error.message : "Lỗi không xác định"}
        </Alert>
      ) : children}
    </Box>
  );
}
