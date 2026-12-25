import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

/**
 * top: pixels from the top of the PET's box down to its head (petHeadTop). align: which way the bubble grows so it stays on screen.
 * tail: pixels from the aligned edge (the box's middle for "center") to the PET's head.
 */
type Props = { name?: string; text: string; top: number; align: "left" | "center" | "right"; tail: number; children?: ReactNode };

/** The speech bubble over the PET's head: who speaks, the line, and under it the answers the student can pick. Place inside the PET's positioned box. */
export function PetBubble({ name, text, top, align, tail, children }: Props) {
  return (
    <Box
      sx={{
        position: "absolute",
        top: top - 12,
        ...(align === "center" ? { left: "50%", transform: "translate(-50%, -100%)" } : { [align]: 0, transform: "translateY(-100%)" }),
        width: "max-content",
        maxWidth: 260,
        px: 1.5,
        py: 1,
        borderRadius: `${tokens.radius.card}px`,
        bgcolor: "background.paper",
        color: "text.primary",
        border: "1px solid",
        borderColor: "divider",
        boxShadow: tokens.shadow.float,
        pointerEvents: "auto",
        "@keyframes petBubbleIn": { from: { opacity: 0 }, to: { opacity: 1 } },
        animation: `petBubbleIn ${tokens.motion.duration.base}ms ${tokens.motion.easing.standard}`,
        "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        // The tail points at the head.
        "&::after": {
          content: '""', position: "absolute", bottom: -7, width: 12, height: 12, bgcolor: "background.paper", borderRight: "1px solid", borderBottom: "1px solid", borderColor: "divider", transform: "rotate(45deg)",
          ...(align === "center" ? { left: "calc(50% - 6px)" } : { [align]: tail - 6 }),
        },
      }}
    >
      {name ? <Typography sx={{ ...tokens.type.smallStrong, color: "primary.main" }}>{name}</Typography> : null}
      <Typography role="status" variant="body2">{text}</Typography>
      {children ? <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.5, mt: 1 }}>{children}</Stack> : null}
    </Box>
  );
}
