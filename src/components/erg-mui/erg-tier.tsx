import type { ReactNode } from "react";
import Box from "@mui/material/Box";

import { RANK_NAMES, type TierKey } from "@/domain/student-tier/tiers";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import type { CrestKey } from "@/themes/erg-tier-crest-tokens";

const tk = ergEnterpriseTokens;

/**
 * Avatar ring for a tier. Drawn with padding + gradient + box-shadow (no `outline`),
 * so it stays round on Safari 15 (spec 3.1). `size` is the inner avatar in px.
 */
export function ErgTierFrame({ tier, size, children }: { tier: TierKey | null; size: number; children: ReactNode }) {
  if (!tier) return <>{children}</>;
  return (
    <Box
      component="span"
      sx={{
        background: tk.tier[tier].frame,
        borderRadius: "50%",
        boxShadow: tk.tier[tier].glow,
        display: "inline-grid",
        flexShrink: 0,
        height: size + 6,
        p: "3px",
        placeItems: "center",
        position: "relative",
        width: size + 6,
        "& > *": { border: `2px solid ${tk.color.surface}`, height: size, width: size, boxSizing: "border-box" },
      }}
    >
      {children}
    </Box>
  );
}

/** Rank emblem: the same v5 art as the sidebar crest's banner, "dct" = Đại cao thủ, "td" = Thách đấu. */
export function ErgRankEmblem({ tier, size, label }: { tier: CrestKey; size: number; label?: string }) {
  return <Box alt={label ?? RANK_NAMES[tier]} component="img" src={`/rank-frames/emblem-${tier}.webp`} sx={{ display: "inline-block", filter: "drop-shadow(0 2px 3px rgba(16,24,40,.18))", flexShrink: 0, height: size, objectFit: "contain", width: size }} />;
}

export function ErgTierChip({ tier, children }: { tier: TierKey; children: ReactNode }) {
  return (
    <Box
      component="span"
      sx={{
        alignItems: "center",
        background: tk.tier[tier].chip,
        borderRadius: `${tk.radius.chip}px`,
        color: tk.tier[tier].ink,
        display: "inline-flex",
        fontSize: "0.6875rem",
        fontWeight: "bold",
        height: 22,
        px: "8px",
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </Box>
  );
}
