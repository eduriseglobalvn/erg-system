import type { ReactNode } from "react";
import MuiStack from "@mui/material/Stack";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

// Themed tokens: the student portal follows the scheme picked on "Tài khoản".
const c = ergEnterpriseTokens.color;
export const MUI_PRIMARY = c.primary;
export const MUI_PRIMARY_DARK = c.primaryHover;
export const MUI_RED = c.brandRed;
export const MUI_NAVY = c.text;
export const MUI_TEXT = c.text;
export const MUI_MUTED = c.textMuted;
export const MUI_BORDER = c.border;
export const MUI_DIVIDER = c.divider;
export const MUI_BG = c.surfaceSubtle;
export const MUI_SURFACE = c.surface;
export const MUI_CARD_SHADOW = ergEnterpriseTokens.shadow.xs;
export const LOGO_URL = "https://media.erg.edu.vn/logo/erg.png";

export const elevatedCardSx = {
  bgcolor: MUI_SURFACE,
  border: `1px solid ${MUI_BORDER}`,
  borderRadius: "16px",
  boxShadow: MUI_CARD_SHADOW,
};

export const elevatedPaperSx = {
  bgcolor: MUI_SURFACE,
  border: `1px solid ${MUI_BORDER}`,
  borderRadius: "16px",
  boxShadow: ergEnterpriseTokens.shadow.xs,
};

export const primaryButtonSx = {
  bgcolor: MUI_PRIMARY,
  boxShadow: ergEnterpriseTokens.shadow.xs,
  color: c.onPrimary,
  fontWeight: 600,
  borderRadius: `${ergEnterpriseTokens.radius.md}px`,
  textTransform: "none",
  "&:hover": {
    bgcolor: MUI_PRIMARY_DARK,
    boxShadow: ergEnterpriseTokens.shadow.sm,
  },
};

export function Stack({
  alignItems,
  justifyContent,
  sx,
  ...props
}: {
  alignItems?: unknown;
  children?: ReactNode;
  direction?: unknown;
  justifyContent?: unknown;
  spacing?: unknown;
  sx?: unknown;
  [key: string]: unknown;
}) {
  const layoutSx = {
    ...(alignItems !== undefined ? { alignItems } : {}),
    ...(justifyContent !== undefined ? { justifyContent } : {}),
  };

  return (
    <MuiStack
      {...(props as Record<string, unknown>)}
      sx={[Object.keys(layoutSx).length ? layoutSx : null, sx].filter(Boolean) as never}
    />
  );
}
