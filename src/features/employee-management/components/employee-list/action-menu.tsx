import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";

export function EmployeeActionMenu({
  anchorEl,
  onAssignRole,
  onClose,
  onPurge,
  onToggleStatus,
  onView,
  status,
}: {
  anchorEl: HTMLElement | null;
  onAssignRole: () => void;
  onClose: () => void;
  /** Only passed for Quản trị; the backend refuses everyone else. */
  onPurge?: () => void;
  onToggleStatus: () => void;
  onView: () => void;
  status?: string;
}) {
  return (
    <Menu anchorEl={anchorEl} onClose={onClose} open={Boolean(anchorEl)}>
      <MenuItem onClick={onView}>Xem hồ sơ</MenuItem>
      <MenuItem onClick={onAssignRole}>Gán nhóm quyền</MenuItem>
      {/* An invited account is not locked, so there is nothing to unlock. */}
      {status === "INVITED" ? null : <MenuItem onClick={onToggleStatus}>{status === "ACTIVE" ? "Khoá tài khoản" : "Mở khoá tài khoản"}</MenuItem>}
      {onPurge ? <MenuItem onClick={onPurge} sx={{ color: "error.main" }}>Xoá vĩnh viễn tài khoản</MenuItem> : null}
    </Menu>
  );
}
