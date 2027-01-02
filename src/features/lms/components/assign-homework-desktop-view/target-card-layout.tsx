import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** List of people inside the «Người nhận» part; it scrolls by itself so the parts below stay near. */
export function TargetCardShell({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.control}px`, display: "flex", flexDirection: "column", maxHeight: 480, overflow: "hidden", position: "relative" }}>
      {children}
    </Box>
  );
}

export function TargetCardHeader({ aside, select, selectedLabel }: { aside: ReactNode; select: ReactNode; selectedLabel: string }) {
  return (
    <Box sx={{ alignItems: "center", borderBottom: `1px solid ${t.color.divider}`, display: "flex", flexShrink: 0, flexWrap: "wrap", gap: 1.5, px: 2, py: 1.5 }}>
      {select}
      <Typography component="span" sx={{ bgcolor: t.color.primarySofter, borderRadius: `${t.radius.chip}px`, color: t.statusTint.info.color, fontWeight: "fontWeightBold", px: 1.25, py: 0.5 }} variant="caption">Đã chọn {selectedLabel}</Typography>
      <Box sx={{ flex: "1 1 240px" }}>{aside}</Box>
    </Box>
  );
}

export function TargetPreviewPanel({
  actions,
  children,
  meta,
  search,
  title,
}: {
  actions: ReactNode;
  children: ReactNode;
  meta: string;
  search: ReactNode;
  title: string;
}) {
  return (
    <Paper
      elevation={3}
      onClick={(event) => event.stopPropagation()}
      sx={{
        position: "fixed",
        left: "50%",
        top: "50%",
        zIndex: 50,
        display: "flex",
        height: "min(680px, calc(100vh - 48px))",
        width: "min(1120px, calc(100vw - 32px))",
        transform: "translate(-50%, -50%)",
        flexDirection: "column",
        overflow: "hidden",
        borderRadius: `${t.radius.card}px`,
        border: `1px solid ${t.color.border}`,
      }}
    >
      <Box sx={{ flexShrink: 0, px: 2.5, py: 1.5 }}>
        <Box sx={{ mb: 1.5, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1.5 }}>
          <Box>
            <Typography component="h4" variant="subtitle1" sx={{ fontWeight: "fontWeightBold" }}>{title}</Typography>
            <Typography variant="body2" sx={{ color: "text.secondary", fontWeight: "fontWeightMedium" }}>{meta}</Typography>
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>{actions}</Box>
        </Box>
        {search}
      </Box>
      {children}
    </Paper>
  );
}
