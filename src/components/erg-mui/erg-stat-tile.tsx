import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type ErgStatTone = "primary" | "success" | "warning" | "danger";

const TONES: Record<ErgStatTone, { ink: string; soft: string }> = {
  primary: { ink: t.color.primary, soft: t.color.primarySofter },
  success: { ink: t.color.success, soft: t.color.successSoft },
  warning: { ink: t.color.warning, soft: t.color.warningSoft },
  danger: { ink: t.color.danger, soft: t.color.dangerSoft },
};

/** Number tile with a tinted icon and an optional 0-100 bar; `value` null shows "—". */
export function ErgStatTile({ icon, label, value, hint, tone = "primary", progress }: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: ErgStatTone;
  progress?: number | null;
}) {
  const { ink, soft } = TONES[tone];
  return (
    <Box sx={{ bgcolor: "background.paper", border: 1, borderColor: t.color.border, borderRadius: `${t.radius.card}px`, display: "grid", gap: 1.25, minWidth: 0, overflow: "hidden", p: 2, position: "relative" }}>
      <Box aria-hidden sx={{ bgcolor: ink, height: 3, left: 0, position: "absolute", right: 0, top: 0 }} />
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.25, minWidth: 0 }}>
        <Box aria-hidden sx={{ bgcolor: soft, borderRadius: `${t.radius.control}px`, color: ink, display: "grid", flexShrink: 0, height: 36, placeItems: "center", width: 36, "& svg": { fontSize: t.size.iconMd } }}>{icon}</Box>
        <Typography noWrap variant="body2" sx={{ color: "text.secondary" }}>{label}</Typography>
      </Box>
      <Typography component="p" variant="h5" sx={{ fontVariantNumeric: "tabular-nums" }}>{value ?? "—"}</Typography>
      {progress != null ? (
        <Box aria-hidden sx={{ bgcolor: t.color.divider, borderRadius: `${t.radius.chip}px`, height: 6, overflow: "hidden" }}>
          <Box sx={{ bgcolor: ink, borderRadius: "inherit", height: "100%", transition: `width ${t.motion.duration.slow}ms`, width: `${Math.max(0, Math.min(100, progress))}%` }} />
        </Box>
      ) : null}
      {hint ? <Typography variant="caption" sx={{ color: "text.secondary" }}>{hint}</Typography> : null}
    </Box>
  );
}
