import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/**
 * Page frame of a Teacher screen (the shell renders pages flush): one margin and one header
 * position for every screen. A phone view with its own top bar passes `phoneTitle={false}`.
 */
export function TeacherPageFrame({
  actions,
  children,
  description,
  phoneTitle = true,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  description?: ReactNode;
  phoneTitle?: boolean;
  title: ReactNode;
}) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0, pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 } }}>
      <Box sx={{ alignItems: "center", display: { md: "flex", xs: phoneTitle ? "flex" : "none" }, flexWrap: "wrap", gap: { md: 2, xs: 1 }, justifyContent: "space-between", mb: 0.5 }}>
        {/* On a narrow screen the actions drop to their own line instead of squeezing the title. */}
        <Box sx={{ flex: { md: "1 1 240px", xs: "1 1 160px" }, minWidth: 0 }}>
          <Typography component="h1" sx={t.type.pageTitle}>{title}</Typography>
          {description ? <Typography color="text.secondary" component="div" sx={{ ...t.type.pageLead, mt: 0.25 }}>{description}</Typography> : null}
        </Box>
        {actions ? <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>{actions}</Box> : null}
      </Box>
      {children}
    </Box>
  );
}
