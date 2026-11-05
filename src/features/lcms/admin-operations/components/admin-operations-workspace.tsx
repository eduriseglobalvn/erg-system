import { lazy } from "react";
import { DashboardPageShell } from "@/components/dashboard/dashboard-page-shell";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { DashboardLeaf } from "@/layouts/dashboard/types/dashboard-types";
import type { ManagementScope } from "@/types/scope-types";
import type { ClassroomSchool, ClassroomSnapshot } from "@/domain/school/classroom-types";
import { AdminOverview } from "./admin-operations-overview";
import { CenterManagement } from "./admin-operations-center-management";
import { InternalDocsWorkspace, SheetImportWorkspace, getScopeDescription, getScopedCenters } from "./admin-operations-support";

// Heaviest part of this chunk (user/role management); only two leaves need it.
const UserAccessControlWorkspace = lazy(() =>
  import("@/features/lcms/admin-operations/components/user-access-control-workspace").then((module) => ({
    default: module.UserAccessControlWorkspace,
  })),
);

export type AdminOperationsWorkspaceProps = {
  activeLeaf: DashboardLeaf;
  centers: ClassroomSchool[];
  classes: ClassroomSnapshot[];
  managementScope: ManagementScope;
  onOpenLeaf: (leafId: string) => void;
};

export function AdminOperationsWorkspace({
  activeLeaf,
  centers,
  classes,
  managementScope,
  onOpenLeaf,
}: AdminOperationsWorkspaceProps) {
  const scopedCenters = getScopedCenters(managementScope, centers);
  const scopedCenterIds = scopedCenters.map((center) => center.id);
  const scopedClasses = classes.filter((snapshot) => scopedCenterIds.includes(snapshot.schoolId));
  const scopedStudentCount = scopedCenters.reduce((total, center) => total + center.activeStudents, 0);
  const scopeDescription = getScopeDescription(managementScope, scopedCenters);

  if (activeLeaf.variant === "admin-members") {
    return (
      <Box component="main" sx={{ bgcolor: "background.default", height: "100%", minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", p: 2, pb: 12, scrollPaddingBottom: 12 }}>
        <UserAccessControlWorkspace defaultSection="profile" scopeDescription={scopeDescription} />
      </Box>
    );
  }

  if (activeLeaf.variant === "admin-permissions") {
    return (
      <Box component="main" sx={{ bgcolor: "background.default", height: "100%", minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", p: 2, pb: 12, scrollPaddingBottom: 12 }}>
        <UserAccessControlWorkspace defaultSection="access" scopeDescription={scopeDescription} />
      </Box>
    );
  }

  if (activeLeaf.variant === "admin-internal-docs") {
    return (
      <Box component="main" sx={{ bgcolor: "background.default", display: "flex", flexDirection: "column", height: "100%", minHeight: 0, overflow: "hidden" }}>
        <InternalDocsWorkspace activeLeaf={activeLeaf} />
      </Box>
    );
  }

  if (activeLeaf.variant === "admin-centers") {
    return (
      <Box component="main" sx={{ bgcolor: "background.default", height: "100%", minHeight: 0, overflow: "hidden", p: { xs: 1.5, lg: 2 } }}>
        <CenterManagement
          centers={scopedCenters}
          classes={scopedClasses}
          managementScope={managementScope}
          onCreateUnit={() => onOpenLeaf("admin-create-unit")}
          scopeDescription={scopeDescription}
        />
      </Box>
    );
  }

  return (
    <DashboardPageShell
      badge="Admin ERG"
      title={activeLeaf.title}
      description={activeLeaf.description}
      breadcrumbs={activeLeaf.breadcrumb}
      actions={getAdminActions(activeLeaf, onOpenLeaf)}
      headerContent={
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1}
          sx={{ alignItems: { md: "center" }, bgcolor: "background.default", border: 1, borderColor: "divider", borderRadius: 1.5, justifyContent: { md: "space-between" }, px: 1.5, py: 1 }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography color="text.secondary" component="p" sx={{ fontWeight: "fontWeightBold", textTransform: "uppercase" }} variant="caption">Phạm vi đang xem</Typography>
            <Typography component="p" noWrap sx={{ fontWeight: "fontWeightBold" }} variant="caption">{scopeDescription}</Typography>
          </Box>
          <Chip label="Quyền ERG" size="small" color="secondary" />
        </Stack>
      }
    >
      {activeLeaf.variant === "admin-overview" ? (
        <AdminOverview
          centers={scopedCenters}
          classCount={scopedClasses.length}
          onOpenLeaf={onOpenLeaf}
          studentCount={scopedStudentCount}
        />
      ) : null}
      {activeLeaf.variant === "admin-sheet-import" ? (
        <SheetImportWorkspace managementScope={managementScope} centers={scopedCenters} classes={scopedClasses} />
      ) : null}
    </DashboardPageShell>
  );
}

export function getAdminActions(activeLeaf: DashboardLeaf, onOpenLeaf: (leafId: string) => void) {
  if (activeLeaf.variant === "admin-overview") {
    return (
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        <Button disabled title="Chưa có contract báo cáo tổng hợp cho workspace này." variant="outlined" size="small">Xuất báo cáo</Button>
        <Button variant="outlined" size="small" onClick={() => onOpenLeaf("resources")}>Tài nguyên</Button>
        <Button
          variant="contained"
          size="small"
          onClick={() => onOpenLeaf("admin-create-unit")}
        >
          Tạo trường/trung tâm
        </Button>
      </Box>
    );
  }

  if (activeLeaf.variant === "admin-centers") {
    return null;
  }

  if (activeLeaf.variant === "admin-members") {
    return <Button disabled title="Mở User Access Control để tạo thành viên theo contract." variant="contained" size="small">Thêm thành viên</Button>;
  }

  return <Button disabled title="Chưa có contract báo cáo cho workspace này." variant="outlined" size="small">Xuất báo cáo</Button>;
}
