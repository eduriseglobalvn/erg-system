import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import ArrowBackIosNewRoundedIcon from "@mui/icons-material/ArrowBackIosNewRounded";

import { monoSx, useGo } from "@/features/ams/mobile/mobile-ui";

export interface MobileTopBarProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Path of the back target; no back button when omitted. */
  backTo?: string;
  /** Leading slot used instead of the back button (avatar on home/menu). */
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Render the title in the mono face (asset codes). */
  mono?: boolean;
}

/** Shared phone header: back button, title (the page's h1), optional subtitle and trailing action. Tap targets are 44px. */
export function MobileTopBar({ title, subtitle, backTo, leading, trailing, mono = false }: MobileTopBarProps) {
  const go = useGo();
  return (
    <Box sx={{ alignItems: "center", display: "flex", gap: 1.5, mb: 2, minHeight: 44, minWidth: 0 }}>
      {leading ??
        (backTo ? (
          <IconButton aria-label="Quay lại" onClick={() => go(backTo)} sx={{ height: 44, width: 44 }}>
            <ArrowBackIosNewRoundedIcon fontSize="small" />
          </IconButton>
        ) : null)}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="h1" noWrap sx={mono ? monoSx : undefined} variant="h6">
          {title}
        </Typography>
        {subtitle ? <Typography color="text.secondary" noWrap variant="caption">{subtitle}</Typography> : null}
      </Box>
      {trailing}
    </Box>
  );
}
