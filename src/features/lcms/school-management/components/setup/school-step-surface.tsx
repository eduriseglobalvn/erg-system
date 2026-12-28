import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

/** Card of one setup section: title and one-line description on the left, the section's actions on the right. */
export function SchoolStepSurface({ action, children, description, title }: {
  action?: ReactNode;
  children: ReactNode;
  description?: string;
  title: string;
}) {
  return (
    <Paper variant="outlined" sx={{ overflow: "hidden" }}>
      <Box sx={{ alignItems: { xs: "flex-start", sm: "center" }, borderBottom: "1px solid", borderColor: "divider", display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 1.5, justifyContent: "space-between", px: { xs: 2, md: 2.5 }, py: 1.5 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h2" variant="h5">{title}</Typography>
          {description ? <Typography color="text.secondary" variant="body2">{description}</Typography> : null}
        </Box>
        {action ? <Box sx={{ alignItems: "center", display: "flex", flexShrink: 0, flexWrap: "wrap", gap: 1 }}>{action}</Box> : null}
      </Box>
      <Box sx={{ p: { xs: 2, md: 2.5 } }}>{children}</Box>
    </Paper>
  );
}
