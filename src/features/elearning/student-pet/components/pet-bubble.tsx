import { useEffect, useState, type ReactNode } from "react";
import BedtimeIcon from "@mui/icons-material/Bedtime";
import FavoriteIcon from "@mui/icons-material/Favorite";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import type { PetMood, PetTier } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens } from "@/themes/erg-pet-shop-tokens";

/**
 * top: pixels from the top of the PET's box down to its head (petHeadTop). align: which way the bubble grows so it stays on screen.
 * tail: pixels from the aligned edge to the PET's head (unused for "center"). tier: the PET's rarity tints the bubble. mood: the small badge on its corner.
 */
type Props = { name?: string; text: string; tier: PetTier | null; mood?: PetMood; top: number; align: "left" | "center" | "right"; tail: number; children?: ReactNode };

const TYPING_MS = 450;
const TAIL_W = 26;
const MOOD_ICON: Partial<Record<PetMood, typeof FavoriteIcon>> = { happy: FavoriteIcon, hungry: RestaurantIcon, sleepy: BedtimeIcon };

/** Three dots for a moment, then the line: the PET "thinks" before each new thing it says. */
function Line({ text, dot }: { text: string; dot: string }) {
  const [typing, setTyping] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setTyping(false), TYPING_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Typography role="status" variant="body2" sx={{ color: "text.secondary" }}>
      {typing ? (
        <Box component="span" aria-label="…" sx={{ display: "inline-flex", gap: 0.75, py: 0.75, "@keyframes petDot": { "0%, 60%, 100%": { translate: "0 0", opacity: 0.3 }, "30%": { translate: "0 -4px", opacity: 0.8 } } }}>
          {[0, 150, 300].map((delay) => (
            <Box key={delay} component="span" sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: dot, animation: `petDot 1.1s ${delay}ms ease-in-out infinite`, "@media (prefers-reduced-motion: reduce)": { animation: "none", opacity: 0.5 } }} />
          ))}
        </Box>
      ) : text}
    </Typography>
  );
}

/** The PET's soft speech bubble over its head: its name, the line, and under it the answers the student can pick. Place inside the PET's positioned box. */
export function PetBubble({ name, text, tier, mood, top, align, tail, children }: Props) {
  const paint = ergPetShopTokens.bubble[tier ?? "C"];
  const Mood = mood ? MOOD_ICON[mood] : undefined;
  return (
    <Box
      sx={{
        position: "absolute",
        top: top - 22,
        ...(align === "center" ? { left: "50%", translate: "-50% -100%" } : { [align]: 0, translate: "0 -100%" }),
        width: "max-content",
        maxWidth: 260,
        pointerEvents: "auto",
        // No outline: one soft shadow under the body and the tail together lifts the bubble off the page.
        filter: `drop-shadow(0 1px 1px ${ergPetShopTokens.bubbleEdge}) drop-shadow(0 10px 16px ${paint.shadow})`,
        transformOrigin: "50% 100%",
        "@keyframes petBubbleIn": { from: { opacity: 0, scale: "0.85" }, to: { opacity: 1, scale: "1" } },
        animation: `petBubbleIn ${tokens.motion.duration.base}ms ${tokens.motion.easing.emphasized}`,
        "@media (prefers-reduced-motion: reduce)": { animation: "none" },
      }}
    >
      <Box sx={{ position: "relative", px: 2.25, pt: 1.5, pb: 1.75, borderRadius: "34px 38px 32px 36px / 32px 30px 36px 34px", background: `linear-gradient(180deg, ${ergPetShopTokens.bubbleFill} 40%, ${paint.tint})` }}>
        {name ? <Typography component="span" sx={{ ...tokens.type.label, display: "block", color: paint.ink }}>{name}</Typography> : null}
        <Line key={text} text={text} dot={paint.ink} />
        {children ? (
          <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.5, mt: 1, "& .MuiButton-root": { borderRadius: `${tokens.radius.chip}px`, border: 0, bgcolor: paint.pill, color: paint.ink } }}>
            {children}
          </Stack>
        ) : null}
        {Mood ? (
          <Box aria-hidden sx={{ position: "absolute", top: -9, right: -6, width: 26, height: 26, borderRadius: "50%", bgcolor: ergPetShopTokens.bubbleFill, display: "grid", placeItems: "center" }}>
            <Mood sx={{ width: 15, height: 15, color: mood === "happy" ? ergPetShopTokens.bubbleHeart : paint.ink }} />
          </Box>
        ) : null}
        <Box
          component="svg"
          viewBox="0 0 26 19"
          aria-hidden
          sx={{
            position: "absolute",
            bottom: -15,
            width: TAIL_W,
            height: 19,
            fill: paint.tint,
            ...(align === "center" ? { left: `calc(50% - ${TAIL_W / 2}px)` } : { [align]: tail - TAIL_W / 2 }),
            transform: align === "right" ? "scaleX(-1)" : undefined,
          }}
        >
          <path d="M0 0H26C25 9 18 16 8 18C4.5 18.8 3 16 4.5 13.5C6.5 10 6 5 0 0Z" />
        </Box>
      </Box>
    </Box>
  );
}
