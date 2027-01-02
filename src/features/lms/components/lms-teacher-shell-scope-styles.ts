import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

export function scopeSelectSx({ minWidth, maxWidth, variant }: { minWidth: number; maxWidth?: number; variant: "title" | "pill" }) {
  const isTitle = variant === "title";
  return {
    bgcolor: isTitle ? "background.paper" : ergEnterpriseTokens.color.surfaceMuted,
    borderRadius: `${ergEnterpriseTokens.radius.control}px`,
    minWidth,
    maxWidth: maxWidth ?? (isTitle ? 238 : minWidth + 54),
    transition: "background-color 160ms ease, box-shadow 160ms ease",
    "&:hover": {
      backgroundColor: ergEnterpriseTokens.color.surfaceMuted,
    },
    "& .MuiOutlinedInput-notchedOutline": {
      borderColor: ergEnterpriseTokens.color.border,
    },
    "&:hover .MuiOutlinedInput-notchedOutline": {
      borderColor: ergEnterpriseTokens.color.borderStrong,
    },
    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
      borderColor: "rgba(0, 113, 227,0.30)",
      borderWidth: 1,
    },
    "&.Mui-focused": {
      boxShadow: "0 0 0 3px rgba(0, 113, 227,0.08)",
    },
    "& .MuiSelect-select": {
      alignItems: "center",
      display: "flex",
      height: isTitle ? 38 : 32,
      minHeight: isTitle ? "38px !important" : "32px !important",
      pl: isTitle ? "8px !important" : "10px !important",
      pr: isTitle ? "28px !important" : "30px !important",
      py: 0,
    },
    "& .MuiSelect-icon": {
      color: "text.secondary",
      fontSize: ergEnterpriseTokens.size.iconSm,
      right: isTitle ? 6 : 7,
    },
  };
}

export const scopeMenuProps = {
  slotProps: {
    paper: {
      sx: {
        border: "1px solid rgba(145,158,171,0.14)",
        borderRadius: "12px",
        boxShadow: "0 18px 42px rgba(28,37,46,0.12)",
        mt: 1,
        p: 0.5,
        minWidth: 280,
        "& .MuiList-root": { p: 0 },
      },
    },
  },
};

export const scopeMenuItemSx = {
  alignItems: "center",
  borderRadius: `${ergEnterpriseTokens.radius.sm}px`,
  display: "flex",
  gap: 1.25,
  minHeight: 44,
  px: 1.25,
  py: 1,
  "&.Mui-selected": {
    bgcolor: "rgba(145,158,171,0.12)",
  },
  "&.Mui-selected:hover": {
    bgcolor: "rgba(145,158,171,0.16)",
  },
};
