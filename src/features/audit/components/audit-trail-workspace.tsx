import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import TablePagination from "@mui/material/TablePagination";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ErgErrorState } from "@/components/erg-mui/erg-feedback";
import { AuditFilterBar } from "@/features/audit/components/audit-filter-bar";
import { AuditTable } from "@/features/audit/components/audit-table";
import { auditQueryKeys, downloadAuditExport, listAuditEvents } from "@/features/audit/api/audit-api";
import { AUDIT_MAX_PAGE_SIZE, type AuditFilters } from "@/features/audit/types/audit-types";
import { auditGroup, type AuditGroup } from "@/features/audit/utils/audit-display";
import { hasApiBase, isBffAuthEnabled } from "@/lib/api-client";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { getAuthScope, getCurrentAccount } from "@/platform/auth/api/auth-storage";
import { evaluatePermission } from "@/platform/auth/permissions/permission-evaluator";

type GroupFilter = AuditGroup | "staff" | "all";
const GROUP_OPTIONS: Array<{ label: string; value: GroupFilter }> = [
  { label: "Quản trị và đăng nhập", value: "staff" },
  { label: "Quản trị", value: "admin" },
  { label: "Đăng nhập", value: "login" },
  { label: "Hoạt động học sinh", value: "student" },
  { label: "Tất cả", value: "all" },
];
// shortcut: the group is filtered on the loaded page (the API has no such parameter), so pages are loaded 100 rows at a time to keep them from coming out near empty; move it to the server with erg-spring-boot#257.
const PAGE_SIZE = AUDIT_MAX_PAGE_SIZE;

export function AuditTrailWorkspace({ scopeId }: { scopeId?: string }) {
  const [filters, setFilters] = useState<AuditFilters>({ page: 0, size: PAGE_SIZE });
  // Student activity (themes, PET, chat, games) is most of the log and is hidden until asked for.
  const [group, setGroup] = useState<GroupFilter>("staff");
  const tenantId = getDefaultTenantId();
  const accountId = getCurrentAccount("lcms")?.id?.trim() || "bff-session";
  const session = getAuthScope("lcms").session;
  const canRead = isBffAuthEnabled() || evaluatePermission({ permission: "audit.read", grantedPermissions: session?.permissions ?? [], deniedPermissions: session?.deniedPermissions ?? [] });
  const canExport = evaluatePermission({ permission: "audit.export", grantedPermissions: session?.permissions ?? [], deniedPermissions: session?.deniedPermissions ?? [] });
  const eventsQuery = useQuery({
    queryKey: auditQueryKeys.events(tenantId, accountId, "ADMIN", scopeId, filters),
    queryFn: ({ signal }) => listAuditEvents(filters, signal),
    enabled: hasApiBase() && canRead,
    staleTime: QUERY_POLICIES.sensitive.staleTime,
    gcTime: QUERY_POLICIES.sensitive.gcTime,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const exportMutation = useMutation({ mutationFn: (input: AuditFilters) => downloadAuditExport(input) });
  const errorMessage = getAuditErrorMessage(eventsQuery.error);
  const loaded = eventsQuery.data?.items;
  const entries = useMemo(() => (loaded ?? []).filter((entry) => {
    const kind = auditGroup(entry);
    return group === "all" || (group === "staff" ? kind !== "student" : kind === group);
  }), [group, loaded]);
  const hidden = (loaded?.length ?? 0) - entries.length;
  const normalizedFilters = useMemo(() => ({ ...filters, page: Math.max(0, filters.page ?? 0), size: filters.size ?? PAGE_SIZE }), [filters]);

  if (!canRead) return <Alert severity="warning">Bạn không có quyền xem nhật ký hoạt động trong phạm vi quản trị hiện tại.</Alert>;
  if (!hasApiBase()) return <Alert severity="info">API chưa được cấu hình. Nhật ký chỉ hiển thị khi kết nối backend doanh nghiệp.</Alert>;

  return (
    <Paper variant="outlined" sx={{ overflow: "hidden" }}>
      <Box sx={{ alignItems: { xs: "flex-start", md: "center" }, display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between", p: 2 }}>
        <Box>
          <Typography sx={{ fontWeight: 850 }}>Nhật ký thao tác</Typography>
          <Typography color="text.secondary" variant="body2">Bấm vào một dòng để xem chi tiết. Mã định danh nhạy cảm được rút gọn ở giao diện và file xuất.</Typography>
        </Box>
        <TextField label="Nhóm hoạt động" onChange={(event) => setGroup(event.target.value as GroupFilter)} select size="small" sx={{ minWidth: 220, ml: { md: "auto" } }} value={group}>
          {GROUP_OPTIONS.map((option) => <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>)}
        </TextField>
        {canExport ? (
          <Button
            disabled={exportMutation.isPending}
            startIcon={<DownloadRoundedIcon />}
            variant="outlined"
            onClick={() => exportMutation.mutate(normalizedFilters, { onSuccess: (blob) => downloadBlob(blob, `erg-audit-page-${normalizedFilters.page ?? 0}.csv`) })}
          >
            {exportMutation.isPending ? "Đang xuất..." : "Xuất trang hiện tại"}
          </Button>
        ) : null}
      </Box>
      {exportMutation.error ? <Alert severity="error" sx={{ borderRadius: 0 }}>Không thể xuất nhật ký: {getAuditErrorMessage(exportMutation.error)}</Alert> : null}
      <AuditFilterBar filters={filters} onApply={setFilters} onReset={() => setFilters({ page: 0, size: PAGE_SIZE })} />
      {errorMessage ? <Box sx={{ mx: 2, mb: 2 }}><ErgErrorState action={<Button disabled={eventsQuery.isFetching} variant="outlined" onClick={() => void eventsQuery.refetch()}>Thử lại</Button>} description={errorMessage} title="Không thể tải nhật ký" /></Box> : null}
      {!errorMessage && !eventsQuery.isLoading && loaded?.length === 0 ? <Alert severity="info" sx={{ mx: 2, mb: 2 }}>Không có sự kiện phù hợp với bộ lọc.</Alert> : null}
      {!errorMessage && hidden > 0 ? (
        <Alert action={<Button color="inherit" onClick={() => setGroup("all")} size="small" variant="text">Hiện tất cả</Button>} severity="info" sx={{ mx: 2, mb: 2 }}>
          Đang ẩn {hidden} trong {loaded?.length} dòng của trang này vì không thuộc nhóm «{GROUP_OPTIONS.find((option) => option.value === group)?.label}». Nhóm chỉ lọc trong trang đang xem.
        </Alert>
      ) : null}
      {errorMessage ? null : <AuditTable entries={entries} isLoading={eventsQuery.isLoading} />}
      <TablePagination
        component="div"
        count={eventsQuery.data?.totalElements ?? 0}
        page={eventsQuery.data?.page ?? normalizedFilters.page ?? 0}
        rowsPerPage={normalizedFilters.size ?? PAGE_SIZE}
        rowsPerPageOptions={[25, 50, 100]}
        onPageChange={(_, page) => setFilters((current) => ({ ...current, page }))}
        onRowsPerPageChange={(event) => setFilters((current) => ({ ...current, page: 0, size: Number(event.target.value) }))}
      />
    </Paper>
  );
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function getAuditErrorMessage(error: unknown) {
  if (!error) return "";
  if (typeof error === "object" && error !== null && "status" in error && (error as { status?: unknown }).status === 403) return "Bạn không có quyền hoặc scope phù hợp.";
  return error instanceof Error ? error.message : "Lỗi không xác định";
}
