import RefreshCw from "@mui/icons-material/Refresh";
import AlertTriangle from "@mui/icons-material/WarningAmber";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { alpha } from "@mui/material/styles";
import Typography from "@mui/material/Typography";

export function UserAccessErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Box
      sx={(theme) => ({
        bgcolor: alpha(theme.palette.error.main, 0.06),
        border: 1,
        borderColor: alpha(theme.palette.error.main, 0.3),
        borderRadius: 2,
        boxShadow: 1,
        maxWidth: 576,
        p: 2.5,
        textAlign: "left",
        width: "100%",
      })}
    >
      <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1.5 }}>
        <Box
          sx={(theme) => ({
            bgcolor: "background.paper",
            border: 1,
            borderColor: alpha(theme.palette.error.main, 0.3),
            borderRadius: 1.5,
            color: "error.main",
            display: "grid",
            flexShrink: 0,
            height: 40,
            placeItems: "center",
            width: 40,
          })}
        >
          <AlertTriangle fontSize="medium" />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography color="error.main" component="h3" variant="subtitle2">
            Không tải được danh sách thành viên
          </Typography>
          <Typography color="error.main" component="p" sx={{ mt: 0.5, overflowWrap: "anywhere" }} variant="caption">
            {message}
          </Typography>
          <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, mt: 2 }}>
            <Button color="error" onClick={onRetry} size="small" startIcon={<RefreshCw fontSize="small" />} type="button" variant="outlined">
              Tải lại
            </Button>
            <Typography color="error.main" variant="caption">
              Kiểm tra API IAM hoặc đăng nhập lại nếu phiên đã hết hạn.
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
