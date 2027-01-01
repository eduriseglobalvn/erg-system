import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import type LocationOnIcon from "@mui/icons-material/LocationOn";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import type { TkTone } from "./punch-card";

/** Tinted status line under a punch button (canvas: green "Trong vùng …" row). */
export function StatusLine({ icon: Icon, text, tone }: { icon: typeof LocationOnIcon; text: string; tone: TkTone }) {
  const tint = ergEnterpriseTokens.statusTint[tone];
  return (
    <Box sx={{ alignItems: "center", bgcolor: tint.bg, borderRadius: `${ergEnterpriseTokens.radius.control}px`, color: tint.color, display: "flex", gap: 1, px: 1.5, py: 1, width: "100%" }}>
      <Icon aria-hidden fontSize="small" sx={{ color: tint.dot }} />
      <Typography role="status" sx={{ flex: 1, minWidth: 0 }} variant="body2">{text}</Typography>
      {tone === "success" ? <CheckCircleIcon aria-hidden fontSize="small" sx={{ color: tint.dot }} /> : null}
    </Box>
  );
}
