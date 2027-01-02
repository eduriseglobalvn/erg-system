import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ergCardSx } from "@/components/erg-mui/erg-card-parts";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** One numbered part of «Giao bài»; all four sit on the same page, on a computer and on a phone. */
export function AssignStepCard({ aside, children, hint, number, title }: { aside?: ReactNode; children: ReactNode; hint?: string; number: number; title: string }) {
  const id = `assign-section-${number}`;
  return (
    <Box aria-labelledby={id} component="section" sx={{ ...ergCardSx, display: "flex", flexDirection: "column", gap: 1.5, p: { md: 2.5, xs: 2 } }}>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.25 }}>
        <Box aria-hidden sx={{ bgcolor: "primary.main", borderRadius: "50%", color: t.color.onPrimary, display: "grid", flexShrink: 0, height: 28, placeItems: "center", typography: "subtitle2", width: 28 }}>{number}</Box>
        <Typography component="h2" id={id} sx={{ flex: 1, minWidth: 0 }} variant="subtitle1">{title}</Typography>
        {aside}
      </Box>
      {children}
      {hint ? <Typography color="text.secondary" variant="caption">{hint}</Typography> : null}
    </Box>
  );
}
