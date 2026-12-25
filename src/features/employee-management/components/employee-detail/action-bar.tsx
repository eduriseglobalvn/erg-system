import BlockRoundedIcon from "@mui/icons-material/BlockRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import LockResetRoundedIcon from "@mui/icons-material/LockResetRounded";
import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { useState } from "react";
import { appleDesign } from "@/features/employee-management/components/apple-ui-tokens";
import type { EmployeeAccount } from "@/features/employee-management/components/employee-detail/types";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { ergAlpha } from "@/themes/erg-color-schemes";

export function EmployeeActionBar({
  account,
  onEdit,
  onPurge,
  onResetCredential,
  onToggleStatus,
}: {
  account: EmployeeAccount;
  onEdit: () => void;
  /** Only passed for Quản trị. */
  onPurge?: () => void;
  onResetCredential: () => void;
  onToggleStatus: () => void;
}) {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  return (
    <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, mb: 2.5 }}>
      <Button
        size="small"
        variant="outlined"
        startIcon={<EditRoundedIcon fontSize="small" />}
        onClick={() => onEdit()}
        sx={{
          borderColor: appleDesign.colors.borderMedium,
          borderRadius: `${ergEnterpriseTokens.radius.md}px`,
          color: appleDesign.colors.textPrimary,
          fontSize: "0.825rem",
          fontWeight: 600,
          textTransform: "none",
          "&:hover": {
            bgcolor: "rgba(0, 0, 0, 0.04)",
            borderColor: appleDesign.colors.borderHover,
          },
        }}
      >
        Chỉnh sửa hồ sơ
      </Button>
      <Button
        size="small"
        variant="outlined"
        startIcon={account?.status === "ACTIVE" ? <BlockRoundedIcon fontSize="small" /> : <CheckCircleRoundedIcon fontSize="small" />}
        onClick={() => onToggleStatus()}
        sx={{
          borderColor: appleDesign.colors.borderMedium,
          borderRadius: `${ergEnterpriseTokens.radius.md}px`,
          color: account?.status === "ACTIVE" ? appleDesign.colors.textSecondary : appleDesign.colors.greenText,
          fontSize: "0.825rem",
          fontWeight: 600,
          textTransform: "none",
          "&:hover": {
            bgcolor: "rgba(0, 0, 0, 0.04)",
            borderColor: appleDesign.colors.borderHover,
          },
        }}
      >
        {account?.status === "ACTIVE" ? "Khoá tài khoản" : "Mở khoá tài khoản"}
      </Button>
      <Button
        size="small"
        variant="outlined"
        startIcon={<LockResetRoundedIcon fontSize="small" />}
        onClick={() => onResetCredential()}
        sx={{
          borderColor: ergAlpha(ergEnterpriseTokens.color.warning, 0.3),
          borderRadius: `${ergEnterpriseTokens.radius.md}px`,
          color: appleDesign.colors.amberText,
          fontSize: "0.825rem",
          fontWeight: 600,
          textTransform: "none",
          "&:hover": {
            bgcolor: appleDesign.colors.amberSoft,
            borderColor: appleDesign.colors.amber,
          },
        }}
      >
        Đặt lại mật khẩu
      </Button>
      {/* Xoá vĩnh viễn nằm trong menu, tách khỏi các nút dùng hằng ngày. */}
      {onPurge ? (
        <>
          <IconButton
            aria-label="Thao tác khác"
            onClick={(event) => setMenuAnchor(event.currentTarget)}
            size="small"
            sx={{ ml: "auto" }}
          >
            <MoreVertRoundedIcon fontSize="small" />
          </IconButton>
          <Menu anchorEl={menuAnchor} onClose={() => setMenuAnchor(null)} open={Boolean(menuAnchor)}>
            <MenuItem onClick={() => { setMenuAnchor(null); onPurge(); }} sx={{ color: "error.main" }}>
              Xoá vĩnh viễn tài khoản
            </MenuItem>
          </Menu>
        </>
      ) : null}
    </Box>
  );
}
