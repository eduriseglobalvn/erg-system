import AlertTriangle from "@mui/icons-material/WarningAmberOutlined";
import CheckCircle from "@mui/icons-material/CheckCircleOutlined";
import RefreshCw from "@mui/icons-material/Refresh";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha, type SxProps, type Theme } from "@mui/material/styles";
import { StudentSheetImportWorkspace } from "@/features/lcms/admin-operations/components/student-sheet-import-workspace";
import { LearningResourceAuthoringWorkspace } from "@/features/lcms/admin-operations/components/learning-resource-authoring-workspace";
import { LearningResourceLibraryPage } from "@/features/lms/learning-resources/components/learning-resource-library-page";
import type { ClassroomSchool, ClassroomSnapshot } from "@/domain/school/classroom-types";
import type { DashboardLeaf } from "@/layouts/dashboard/types/dashboard-types";
import type { ManagementScope } from "@/types/scope-types";

export function OperationalErrorState({
  message,
  onRetry,
  sx,
  title,
}: {
  message: string;
  onRetry: () => void;
  sx?: SxProps<Theme>;
  title: string;
}) {
  return (
    <Box
      sx={[
        { bgcolor: (theme) => alpha(theme.palette.error.main, 0.06), border: 1, borderColor: "error.main", borderRadius: 2, p: 1.5 },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
        <AlertTriangle color="error" fontSize="small" sx={{ flexShrink: 0, mt: 0.25 }} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography color="error" component="div" sx={{ fontWeight: "fontWeightBold" }} variant="caption">
            {title}
          </Typography>
          <Typography color="error" component="p" sx={{ mt: 0.5, overflowWrap: "anywhere" }} variant="caption">
            {message}
          </Typography>
        </Box>
        <Button
          color="error"
          onClick={onRetry}
          size="small"
          startIcon={<RefreshCw fontSize="inherit" />}
          sx={{ flexShrink: 0 }}
          type="button"
          variant="outlined"
        >
          Tải lại
        </Button>
      </Stack>
    </Box>
  );
}

export function SheetImportWorkspace({
  managementScope,
  centers,
  classes,
}: {
  managementScope: ManagementScope;
  centers: ClassroomSchool[];
  classes: ClassroomSnapshot[];
}) {
  return <StudentSheetImportWorkspace managementScope={managementScope} centers={centers} classes={classes} />;
}

export function InternalDocsWorkspace({ activeLeaf }: { activeLeaf: DashboardLeaf }) {
  if (activeLeaf.id === "resources" || activeLeaf.id === "admin-learning-resources" || activeLeaf.id === "admin-learning-resource-list") {
    return (
      <Box sx={{ height: "100%", minHeight: 0 }}>
        <LearningResourceLibraryPage />
      </Box>
    );
  }

  return (
    <Box sx={{ height: "100%", minHeight: 0, p: 2 }}>
      <LearningResourceAuthoringWorkspace activeLeaf={activeLeaf} />
    </Box>
  );
}

export function CenterRow({ center }: { center: ClassroomSchool }) {
  return (
    <Box
      component="article"
      sx={{
        bgcolor: "background.paper",
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
        boxShadow: 1,
        p: 2,
        transition: "box-shadow 0.2s",
        "&:hover": { boxShadow: 3 },
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{ alignItems: { sm: "center" }, justifyContent: { sm: "space-between" } }}
      >
        <Box>
          <Typography component="h3" sx={{ fontWeight: "fontWeightBold" }} variant="body2">
            {center.name}
          </Typography>
          <Typography color="text.secondary" component="p" sx={{ fontWeight: "fontWeightMedium", mt: 0.25 }} variant="caption">
            {center.activeClasses} lớp đang chạy · {center.activeStudents.toLocaleString("vi-VN")} học sinh
          </Typography>
        </Box>
        <Chip
          size="small"
          color={center.flaggedStudents > 25 ? "warning" : "success"}
          label={center.flaggedStudents > 25 ? "Cần rà soát" : "Vận hành ổn định"}
        />
      </Stack>
      <Box sx={{ borderTop: 1, borderColor: "divider", display: "grid", gap: 1.5, gridTemplateColumns: "repeat(3, 1fr)", mt: 2, pt: 1.5 }}>
        <FieldValue label="Hoàn thành" value={`${center.completionRate}%`} />
        <FieldValue label="Điểm TB" value={`${center.averageScore}`} />
        <FieldValue label="Hỗ trợ" value={`${center.flaggedStudents} em`} />
      </Box>
    </Box>
  );
}

export function ActionItem({ detail, title, urgent }: { detail: string; title: string; urgent?: boolean }) {
  return (
    <Box
      sx={{
        alignItems: "flex-start",
        bgcolor: urgent ? (theme) => alpha(theme.palette.warning.main, 0.06) : "background.paper",
        border: 1,
        borderColor: urgent ? "warning.main" : "divider",
        borderRadius: 2,
        boxShadow: 1,
        display: "flex",
        gap: 1.5,
        p: 2,
        transition: "background-color 0.2s",
        "&:hover": { bgcolor: urgent ? (theme) => alpha(theme.palette.warning.main, 0.1) : "action.hover" },
      }}
    >
      {urgent ? (
        <AlertTriangle color="warning" fontSize="medium" sx={{ flexShrink: 0, mt: 0.25 }} />
      ) : (
        <CheckCircle color="info" fontSize="medium" sx={{ flexShrink: 0, mt: 0.25 }} />
      )}
      <Box>
        <Typography component="h3" sx={{ fontWeight: "fontWeightBold" }} variant="caption">
          {title}
        </Typography>
        <Typography color="text.secondary" component="p" sx={{ mt: 0.5 }} variant="caption">
          {detail}
        </Typography>
      </Box>
    </Box>
  );
}

export function FieldValue({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography color="text.secondary" component="span" sx={{ display: "block", fontWeight: "fontWeightBold", textTransform: "uppercase" }} variant="caption">
        {label}
      </Typography>
      <Typography component="span" sx={{ display: "block", fontWeight: "fontWeightBold", mt: 0.25, overflowWrap: "anywhere" }} variant="caption">
        {value}
      </Typography>
    </Box>
  );
}

export function getScopedCenters(managementScope: ManagementScope, centers: ClassroomSchool[]) {
  if (managementScope.level === "global" && managementScope.centerId) {
    return centers.filter((center) => center.id === managementScope.centerId);
  }

  if (managementScope.level !== "global") {
    return centers.filter((center) => center.id === managementScope.centerId);
  }

  return centers;
}

export function getScopeDescription(managementScope: ManagementScope, centers: ClassroomSchool[]) {
  if (managementScope.level === "global" && !managementScope.centerId) {
    return "ERG toàn hệ thống · tất cả trung tâm";
  }

  const centerNames = centers.map((center) => center.name).join(", ");
  return centerNames ? `ERG toàn hệ thống · ${centerNames}` : "ERG toàn hệ thống";
}
