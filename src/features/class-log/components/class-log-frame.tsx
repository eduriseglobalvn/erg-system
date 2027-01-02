import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { classLogText } from "../domain/class-log-copy";

/** What the page hands to each tab: the school it is about and the tab strip, so every tab lays out the same head. */
export type ClassLogHead = { schoolName?: string; tabs?: ReactNode };

type Props = ClassLogHead & { lead?: string; week: ReactNode; filters?: ReactNode; children: ReactNode };

/** Head of the three books: title and figures with the week on the right, then the tabs with that tab's filters. */
export function ClassLogFrame({ schoolName, lead, week, tabs, filters, children }: Props) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minHeight: 0, pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 } }}>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "space-between" }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h1" sx={t.type.pageTitle}>{classLogText.title}</Typography>
          <Typography color="text.secondary" sx={t.type.pageLead}>{[schoolName, lead].filter(Boolean).join(" · ")}</Typography>
        </Box>
        {week}
      </Box>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between" }}>
        <Box sx={{ maxWidth: "100%" }}>{tabs}</Box>
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>{filters}</Box>
      </Box>
      {children}
    </Box>
  );
}
