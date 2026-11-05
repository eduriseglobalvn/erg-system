import type { ChangeEvent } from "react";
import Search from "@mui/icons-material/Search";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import { AppSelect } from "@/components/erg-mui/app-select";
import {
  Banner,
  EmptyBlock,
  HeaderMetric,
  LoadingBlock,
  MemberRow,
} from "@/features/lcms/admin-operations/components/user-access-control-sections";
import { sectionLabels } from "@/features/lcms/admin-operations/constants/user-access-control";
import type { AccessManagedUser } from "@/features/lcms/admin-operations/api/access-management-api";
import type { WorkspaceSection } from "@/features/lcms/admin-operations/types/user-access-control";

export function UserAccessHeader({
  canCreateTeacher,
  error,
  notice,
  onCreateTeacher,
  scopeDescription,
  users,
}: {
  canCreateTeacher: boolean;
  error: string;
  notice: string;
  onCreateTeacher: () => void;
  scopeDescription?: string;
  users: AccessManagedUser[];
}) {
  return (
    <Box component="header" sx={{ bgcolor: "background.default", borderBottom: 1, borderColor: "divider", px: 3, py: 2.5 }}>
      <Box sx={{ alignItems: { lg: "center" }, display: "flex", flexDirection: { xs: "column", lg: "row" }, gap: 2, justifyContent: { lg: "space-between" } }}>
        <Box sx={{ maxWidth: 768 }}>
          <Typography variant="overline" sx={{ color: "primary.main", display: "block", fontWeight: "fontWeightBold" }}>ERG Identity & Access Management</Typography>
          <Typography variant="h6" component="h2" sx={{ mt: 0.5 }}>Quản lý tài khoản & phân quyền hệ thống</Typography>
          <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mt: 0.5 }}>
            Tập trung vào tài khoản nhân sự: chỉnh hồ sơ đăng nhập, active/deactive, gán vai trò và cấp quyền truy cập LMS/Content theo phạm vi hệ thống.
          </Typography>
          {scopeDescription ? <Typography variant="caption" sx={{ color: "primary.main", display: "block", fontWeight: "fontWeightBold", mt: 1 }}>Cơ sở thụ hưởng: {scopeDescription}</Typography> : null}
        </Box>
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "flex-end" }}>
          <Button disabled={!canCreateTeacher} startIcon={<PersonAddIcon />} variant="contained" onClick={onCreateTeacher}>
            Tạo tài khoản giáo viên
          </Button>
          <Box
            sx={{
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
              borderRadius: 3,
              boxShadow: 1,
              display: "grid",
              flexShrink: 0,
              gridTemplateColumns: "repeat(3, 1fr)",
              overflow: "hidden",
              textAlign: "center",
              "& > * + *": { borderLeft: 1, borderColor: "divider" },
            }}
          >
            <HeaderMetric label="Tổng tài khoản" value={String(users.length)} />
            <HeaderMetric label="Đang active" value={String(users.filter((user) => user.status === "ACTIVE").length)} />
            <HeaderMetric label="Chưa onboarding" value={String(users.filter((user) => !user.isProfileCompleted).length)} />
          </Box>
        </Box>
      </Box>
      {error ? <Banner tone="error">{error}</Banner> : null}
      {notice ? <Banner tone="success">{notice}</Banner> : null}
    </Box>
  );
}

export function UserAccessMemberList({
  hasLoadError,
  loadingUsers,
  onQueryChange,
  onSelect,
  onStatusChange,
  query,
  selectedUserId,
  status,
  users,
}: {
  hasLoadError: boolean;
  loadingUsers: boolean;
  onQueryChange: (value: string) => void;
  onSelect: (userId: string) => void;
  onStatusChange: (value: string) => void;
  query: string;
  selectedUserId: string;
  status: string;
  users: AccessManagedUser[];
}) {
  return (
    <Box component="aside" sx={{ bgcolor: "background.default", borderBottom: { xs: 1, lg: 0 }, borderColor: "divider", borderRight: { lg: 1 } }}>
      <Box sx={{ bgcolor: "background.paper", borderBottom: 1, borderColor: "divider", display: "flex", flexDirection: "column", gap: 1.25, p: 2 }}>
        <Box component="label" sx={{ display: "block", position: "relative" }}>
          <Search fontSize="small" sx={{ color: "text.disabled", left: 12, position: "absolute", top: "50%", transform: "translateY(-50%)" }} />
          <Box
            component="input"
            placeholder="Tìm tên, email, điện thoại..."
            value={query}
            onChange={(event: ChangeEvent<HTMLInputElement>) => onQueryChange(event.target.value)}
            sx={{
              bgcolor: "background.default",
              border: 1,
              borderColor: "divider",
              borderRadius: 2,
              color: "text.primary",
              font: "inherit",
              fontWeight: "fontWeightMedium",
              height: 36,
              outline: "none",
              pl: 4.5,
              pr: 1.5,
              transition: "border-color 0.15s, background-color 0.15s",
              typography: "caption",
              width: "100%",
              "&::placeholder": { color: "text.disabled" },
              "&:focus": { bgcolor: "background.paper", borderColor: "primary.main" },
            }}
          />
        </Box>
        <AppSelect style={{ width: "100%" }} value={status} onChange={(event) => onStatusChange(event.target.value)}>
          <option value="all">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="INACTIVE">Ngừng hoạt động</option>
          <option value="BLOCKED">Đang tạm khóa</option>
          <option value="BANNED">Bị chặn vĩnh viễn</option>
          <option value="PENDING">Chờ kích hoạt</option>
        </AppSelect>
      </Box>

      <Box sx={{ maxHeight: 520, overflowY: "auto", p: 1.75 }}>
        {loadingUsers ? <LoadingBlock label="Đang tải danh sách thành viên..." /> : null}
        {!loadingUsers && users.length === 0 && !hasLoadError ? <EmptyBlock label="Không tìm thấy thành viên nào." /> : null}
        {users.map((user) => (
          <MemberRow key={user.id} user={user} active={user.id === selectedUserId} onClick={() => onSelect(user.id)} />
        ))}
      </Box>
    </Box>
  );
}

export function UserAccessSectionTabs({
  active,
  onChange,
}: {
  active: WorkspaceSection;
  onChange: (section: WorkspaceSection) => void;
}) {
  return (
    <Box sx={{ bgcolor: "background.default", borderBottom: 1, borderColor: "divider", borderRadius: 3, display: "flex", mt: 1, p: 0.5 }}>
      {(Object.keys(sectionLabels) as WorkspaceSection[]).map((section) => (
        <Box
          key={section}
          component="button"
          type="button"
          sx={{
            bgcolor: active === section ? "background.paper" : "transparent",
            border: 1,
            borderColor: active === section ? "divider" : "transparent",
            borderRadius: 2,
            boxShadow: active === section ? 1 : "none",
            color: active === section ? "text.primary" : "text.secondary",
            cursor: "pointer",
            flex: 1,
            font: "inherit",
            fontWeight: "fontWeightBold",
            py: 1,
            transition: "all 0.15s",
            typography: "caption",
            "&:hover": { color: "text.primary" },
          }}
          onClick={() => onChange(section)}
        >
          {sectionLabels[section]}
        </Box>
      ))}
    </Box>
  );
}
