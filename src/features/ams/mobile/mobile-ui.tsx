import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { useNavigate } from "@tanstack/react-router";

import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { radius, font } = ergEnterpriseTokens;

export const monoSx = { fontFamily: font.mono };

/** Navigate to a plain path string (same call the dock uses). */
export function useGo() {
  const navigate = useNavigate();
  return (href: string) => void navigate({ href });
}

/** Bordered card, no shadow. */
export function MobileCard({ children, title, trailing }: { children: ReactNode; title?: ReactNode; trailing?: ReactNode }) {
  return (
    <Box component="section" sx={{ bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: `${radius.card}px`, mb: 1.5, minWidth: 0, p: 2 }}>
      {title ? (
        <Box sx={{ alignItems: "center", display: "flex", gap: 1, justifyContent: "space-between", mb: 0.5 }}>
          <Typography component="h2" variant="subtitle1">{title}</Typography>
          {trailing}
        </Box>
      ) : null}
      {children}
    </Box>
  );
}

/** Tappable list row (>= 48px). Title and meta truncate. */
export function MobileRow({ title, meta, icon, trailing, onClick, mono = false }: {
  title: ReactNode;
  meta?: ReactNode;
  icon?: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
  mono?: boolean;
}) {
  return (
    <ButtonBase
      disabled={!onClick}
      onClick={onClick}
      sx={{ alignItems: "center", borderTop: "1px solid", borderColor: "divider", display: "flex", gap: 1.5, justifyContent: "flex-start", minHeight: 48, py: 1, textAlign: "left", width: "100%", "&:first-of-type": { borderTop: 0 } }}
    >
      {icon}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap sx={mono ? monoSx : undefined} variant="subtitle2">{title}</Typography>
        {meta ? <Typography color="text.secondary" noWrap variant="caption">{meta}</Typography> : null}
      </Box>
      {trailing ?? (onClick ? <ChevronRightRoundedIcon color="action" fontSize="small" /> : null)}
    </ButtonBase>
  );
}

/** Icon tile used in the quick-action grids. */
export function MobileTile({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <ButtonBase onClick={onClick} sx={{ borderRadius: `${radius.control}px`, display: "flex", flexDirection: "column", gap: 0.75, minHeight: 64, py: 1 }}>
      <Box sx={{ alignItems: "center", bgcolor: "action.hover", borderRadius: `${radius.control}px`, color: "primary.main", display: "flex", height: 40, justifyContent: "center", width: 40 }}>{icon}</Box>
      <Typography variant="caption">{label}</Typography>
    </ButtonBase>
  );
}

export const tileGridSx = { display: "grid", gap: 1, gridTemplateColumns: "repeat(4, minmax(0, 1fr))" } as const;

/** Single-select pill group (wraps; every pill >= 44px tall). */
export function MobileChoice<T extends string>({ options, value, onChange }: { options: Array<{ value: T; label: string }>; value: T; onChange: (v: T) => void }) {
  return (
    <Box role="radiogroup" sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <ButtonBase
            aria-checked={on}
            key={o.value}
            onClick={() => onChange(o.value)}
            role="radio"
            sx={{ bgcolor: on ? "primary.main" : "background.paper", border: "1px solid", borderColor: on ? "primary.main" : "divider", borderRadius: `${radius.chip}px`, color: on ? "primary.contrastText" : "text.primary", minHeight: 44, px: 2 }}
          >
            <Typography variant="body2">{o.label}</Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
}
