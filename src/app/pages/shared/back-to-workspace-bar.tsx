import ArrowBack from "@mui/icons-material/ArrowBack";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { useElearningViewerAccount } from "@/features/elearning/student-dashboard/hooks/use-elearning-viewer-account";
import { useIsStudentPreview } from "@/platform/auth/hooks/use-student-preview";
import { useStudentTheme } from "@/themes/student-theme-store";

// Pages outside the student shell (help, learning outcomes, desktop app) still wear the student's colour scheme.
function StudentScheme() {
  const [account] = useElearningViewerAccount();
  useStudentTheme(useIsStudentPreview() ? undefined : account?.id);
  return null;
}

/** Way back for pages that render outside a portal shell (KE_HOACH 7.4: "không có đường quay lại"). */
export function BackToWorkspaceBar({ href }: { href: string }) {
  return (
    <Box sx={{ bgcolor: "background.default", px: { xs: 2, md: 3 }, pt: 2 }}>
      {href === "/student" ? <StudentScheme /> : null}
      <Button href={href} size="small" startIcon={<ArrowBack />} sx={{ minHeight: 44 }} variant="text">
        Về trang chủ
      </Button>
    </Box>
  );
}
