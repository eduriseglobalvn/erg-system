import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { readPreviewStudentState } from "@/platform/auth/api/auth-token-storage";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/**
 * Shown on every screen while a system administrator works inside someone else's account ("Vào hộ tài khoản"), so it
 * is never mistaken for their own. It floats above the page and stays clear of the phone dock.
 */
export function EnteredAccountBanner() {
  const [name] = useState(() => { const state = readPreviewStudentState(); return state?.entered ? state.label : null; });
  const [leaving, setLeaving] = useState(false);
  if (!name) return null;
  return (
    <Box
      role="status"
      sx={{
        alignItems: "center", bgcolor: "warning.main", borderRadius: `${t.radius.chip}px`, boxShadow: t.shadow.float, color: "warning.contrastText",
        display: "flex", gap: 1, left: "50%", maxWidth: "calc(100vw - 16px)", pl: 2, position: "fixed", pr: 0.5, py: 0.5,
        // On a phone the top bar holds the class picker, so the banner sits just above the dock instead.
        bottom: { sm: "auto", xs: 84 }, top: { sm: 8, xs: "auto" },
        transform: "translateX(-50%)", zIndex: (theme) => theme.zIndex.snackbar + 1,
      }}
    >
      <Typography noWrap sx={{ minWidth: 0 }} variant="subtitle2">Đang vào hộ: {name}</Typography>
      <Button color="inherit" disabled={leaving} onClick={() => { setLeaving(true); void import("@/platform/auth/api/entered-account-session").then((module) => module.leaveAccount()); }} size="small" sx={{ flexShrink: 0 }} variant="outlined">
        Thoát
      </Button>
    </Box>
  );
}
