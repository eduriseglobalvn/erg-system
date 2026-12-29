import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import type { ReactNode } from "react";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { SchoolPageToolbar } from "@/features/lcms/school-management/components/school-page-toolbar";

/** One plain sheet: every block starts on the title's left edge, with no bands or card frames around the page. */
export function SchoolPageShell({ action, children, description, title }: {
  action?: ReactNode;
  children: ReactNode;
  description?: string;
  title: string;
}) {
  const { error, isLoading, refetch } = useSchoolManagementContext();

  // The bottom room on a laptop lets the last row and the pager scroll clear of the floating support button.
  return (
    <Box sx={{ bgcolor: "background.paper", minHeight: "100%", pb: { xs: 2, md: 12 }, pt: { xs: 2, md: 3 }, px: { xs: 2, md: 3.5 } }}>
      <SchoolPageToolbar action={action} description={description} title={title} />
      {isLoading ? (
        <Box sx={{ display: "grid", gap: 2 }}>
          <Skeleton height={40} variant="rounded" />
          <Skeleton height={360} variant="rounded" />
        </Box>
      ) : error ? (
        <Alert action={<Button color="inherit" onClick={() => void refetch()} size="small" variant="text">Thử lại</Button>} severity="error">
          Không thể tải dữ liệu trường: {error instanceof Error ? error.message : "Lỗi không xác định"}
        </Alert>
      ) : children}
    </Box>
  );
}
