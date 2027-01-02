import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import KeyRoundedIcon from "@mui/icons-material/KeyRounded";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useEffect, useState, type ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";

/** The login name and what a teacher does with it; it stays above the tabs. */
export function StudentProfileAccount({ actions, onResetPassword, username }: {
  actions?: ReactNode;
  onResetPassword?: () => void;
  username?: string;
}) {
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");
  useEffect(() => {
    if (copy !== "done") return;
    const timer = window.setTimeout(() => setCopy("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [copy]);

  if (!username) return <Typography color="text.secondary" sx={{ px: 2, py: 1.5 }} variant="body2">Chưa có tài khoản</Typography>;

  // The trailing digits tell two students apart: keep the last few on one line (only a few, or an all-digit name overflows).
  const [, head = username, digits = ""] = /^(.*?)(\d{0,6})$/.exec(username) ?? [];

  async function copyName(name: string) {
    try {
      await navigator.clipboard.writeText(name);
      setCopy("done");
    } catch {
      setCopy("failed");
    }
  }

  return (
    <Box sx={{ borderBottom: 1, borderColor: "divider", px: 2, py: 1.5 }}>
      <Typography color="text.secondary" variant="caption">Tên đăng nhập</Typography>
      <Typography data-testid="login-name" sx={{ fontWeight: "fontWeightBold", mb: 1, overflowWrap: "anywhere", userSelect: "all" }} variant="h6" component="p">
        {head}
        <Box component="span" sx={{ whiteSpace: "nowrap" }}>{digits}</Box>
      </Typography>
      <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: 1 }}>
        <ErgButton onClick={() => void copyName(username)} startIcon={copy === "done" ? <CheckRoundedIcon /> : <ContentCopyRoundedIcon />} type="button" variant="outlined">
          <span aria-live="polite">{copy === "done" ? "Đã sao chép" : "Sao chép"}</span>
        </ErgButton>
        {onResetPassword ? (
          <ErgButton onClick={onResetPassword} startIcon={<KeyRoundedIcon />} type="button" variant="outlined">Cấp lại mật khẩu</ErgButton>
        ) : null}
      </Stack>
      {copy === "failed" ? (
        <Typography color="error" role="alert" sx={{ mt: 1 }} variant="body2">Chưa sao chép được. Thầy cô bấm vào tên đăng nhập để bôi đen rồi chép tay.</Typography>
      ) : null}
      {actions}
    </Box>
  );
}
