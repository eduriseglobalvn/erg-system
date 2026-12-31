import Box from "@mui/material/Box";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import type { ReactNode } from "react";

import { ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgDrawer } from "@/components/erg-mui/erg-overlays";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Detail of the picked row: a column beside the table on wide screens, a drawer over it on narrower ones. */
export function SidePanel({ children, onClose, title }: { children: ReactNode; onClose: () => void; title: string }) {
  const wide = useMediaQuery(useTheme().breakpoints.up("lg"));
  if (!wide) return <ErgDrawer onClose={onClose} open title={title}>{children}</ErgDrawer>;
  return (
    <Box
      aria-label={title}
      component="aside"
      sx={{ alignSelf: "start", bgcolor: "background.paper", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, flex: "0 0 auto", p: 2.5, position: "relative", width: { lg: 380, xl: 440 } }}
    >
      <ErgIconButton label="Đóng chi tiết" onClick={onClose} size="small" sx={{ position: "absolute", right: 12, top: 12 }}><CloseRoundedIcon fontSize="small" /></ErgIconButton>
      {children}
    </Box>
  );
}
