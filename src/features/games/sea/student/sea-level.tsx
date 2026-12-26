// A new level: the banner that comes up over the sea, and the card that stays beside it while the ships are placed.
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";

import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { LEVELS, levelOf } from "@/features/games/sea/engine/sea-levels";
import type { SeaView } from "@/features/games/sea/engine/sea-view";
import { SEA_POINTS } from "@/features/games/sea/ui/sea-copy";

const SHOWN_MS = 3600;
const GOLD = "hsl(46, 100%, 62%)";

/** Who won the level before, by name; the player themself is "Bạn". Empty: nobody did. */
export function championsOf({ champions, rivals }: Pick<SeaView, "champions" | "rivals">): string {
  const names = champions.map((id) => rivals.find((rival) => rival.id === id)?.name ?? "Bạn");
  return names.sort((a, b) => Number(b === "Bạn") - Number(a === "Bạn")).join(", ");
}

/** Mounted anew for every level. The ships can be placed right away: clicks go through it. */
export function LevelBanner({ view }: { view: SeaView }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setGone(true), SHOWN_MS);
    return () => clearTimeout(timer);
  }, []);
  if (gone) return null;
  const { name, news, how, look } = levelOf(view.level);
  const won = championsOf(view);
  return (
    <Box role="status" sx={{ position: "absolute", inset: "0 0 200px", display: "grid", placeItems: "center", pointerEvents: "none", zIndex: 2, "@media (prefers-reduced-motion: no-preference)": { animation: `sea-level ${SHOWN_MS}ms ease both`, "@keyframes sea-level": { "0%": { opacity: 0, transform: "scale(.7)" }, "9%": { opacity: 1, transform: "scale(1.04)" }, "14%, 88%": { opacity: 1, transform: "none" }, "100%": { opacity: 0, transform: "translateY(-30px)" } } } }}>
      <Box sx={{ ...gamePanelSx, border: `3px solid ${GOLD}`, px: 6, py: 2.5, textAlign: "center", background: `linear-gradient(${look.sky[0]}, ${look.sky[1]})`, maxWidth: "min(640px, 80vw)" }}>
        <Typography variant="subtitle1" component="p" sx={{ color: GOLD }}>Màn {view.level}/{LEVELS.length}</Typography>
        <Typography variant="h3" component="p">{name}</Typography>
        <Typography variant="h6" component="p" sx={{ mt: 1 }}>{news}</Typography>
        <Typography variant="body1" component="p">{how}</Typography>
        {won && <Typography variant="subtitle1" component="p" sx={{ mt: 1.25, color: GOLD, display: "flex", alignItems: "center", justifyContent: "center", gap: 0.75 }}><EmojiEventsIcon />Nhất màn trước: {won} (+{SEA_POINTS.level} điểm)</Typography>}
      </Box>
    </Box>
  );
}

export function LevelCard({ level }: { level: number }) {
  const { name, news, how } = levelOf(level);
  return (
    <Box component="section" aria-label="Màn này có gì mới" sx={{ ...gamePanelSx, position: "absolute", right: 16, top: 128, px: 2, py: 1.25, width: 250 }}>
      <Typography variant="caption" component="p" sx={{ color: GOLD }}>Màn {level}/{LEVELS.length} · {name}</Typography>
      <Typography variant="subtitle1" component="h2">{news}</Typography>
      <Typography variant="body2" component="p">{how}</Typography>
    </Box>
  );
}
