import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { type SchoolSectionPath, SchoolSectionTabs } from "@/features/lcms/school-management/components/school-section-tabs";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Frame of the "Trường & lớp" screens: title with one line of facts, actions on the right, then cards on the grey page. */
export function SchoolPage({ actions, back, children, facts, nav, section, title }: {
  actions?: ReactNode;
  /** Link to the page above, over the title. */
  back?: ReactNode;
  children: ReactNode;
  facts?: ReactNode;
  /** Tabs of the page, right under the title. */
  nav?: ReactNode;
  /** Phones have no sidebar, so they switch between the screens of the menu with a tab row. */
  section?: SchoolSectionPath;
  title: ReactNode;
}) {
  // The bottom room on a laptop lets the last row and the pager scroll clear of the floating support button.
  return (
    <Box sx={{ bgcolor: t.color.surfaceSubtle, display: "flex", flexDirection: "column", gap: 2, minHeight: "100%", minWidth: 0, pb: { xs: 2, md: 10 }, pt: { xs: 2, md: 3 }, px: { xs: 2, md: 3.25 } }}>
      {section ? <Box sx={{ display: { md: "none" } }}><SchoolSectionTabs value={section} /></Box> : null}
      {back}
      <Box component="header" sx={{ alignItems: "flex-end", columnGap: 2.5, display: "flex", flexWrap: "wrap", justifyContent: "space-between", rowGap: 1.5 }}>
        <Box sx={{ flex: "1 1 min(300px, 100%)", minWidth: 0 }}>
          <Typography component="h1" sx={{ ...t.type.stat, lineHeight: 1.25 }}>{title}</Typography>
          {facts ? <Box sx={{ color: "text.secondary", mt: 0.5, typography: "body2" }}>{facts}</Box> : null}
        </Box>
        {actions ? <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>{actions}</Box> : null}
      </Box>
      {nav}
      {children}
    </Box>
  );
}
