// What a climber sees over the cliff: height, hearts, the next quick question and how to grab.
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import ShieldIcon from "@mui/icons-material/Shield";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { ROUND } from "@/features/games/climb/engine/climb-rounds";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import type { Phase } from "@/features/games/swing/engine/swing-run";
import { GAME_EXIT_ROOM } from "@/features/games/ui/game-exit";

export const inkSx = { color: "common.white", textShadow: "0 1px 6px rgba(0,0,0,.65)" } as const;
// Above the TanStack devtools button.
export const stageSx = { position: "fixed", inset: 0, zIndex: 100001, overflow: "hidden", bgcolor: "grey.900", userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", touchAction: "none" } as const;

type SwingHudProps = {
  height: number;
  best: number;
  life: { hearts: number; shield: boolean };
  phase: Phase;
  /** One line over the cliff when no question is open. */
  note: string | null;
  ready: boolean;
  onJump: () => void;
  /** Clock, rank, team: whatever the room adds under the height. */
  corner?: ReactNode;
};

export function SwingHud({ height, best, life, phase, note, ready, onJump, corner }: SwingHudProps) {
  const coarse = { display: "none", "@media (pointer: coarse)": { display: "block" } } as const;
  const fine = { "@media (pointer: coarse)": { display: "none" } } as const;
  return (
    <>
      <Box sx={{ ...inkSx, position: "absolute", inset: "0 0 auto 0", p: { xs: 1.75, md: 3 }, pr: GAME_EXIT_ROOM, display: "flex", justifyContent: "space-between", alignItems: "flex-start", pointerEvents: "none" }}>
        <Box sx={{ ...gamePanelSx, px: 2, py: 1, minWidth: 168 }}>
          <Typography variant="h2" component="p" sx={{ fontVariantNumeric: "tabular-nums" }}>{height} m</Typography>
          <Typography variant="body2" component="p" sx={{ fontVariantNumeric: "tabular-nums" }}>Cao nhất: {best} m</Typography>
          {corner}
        </Box>
        <Box role="img" aria-label={`Còn ${life.hearts} trên ${ROUND.hearts} tim${life.shield ? ", có khiên" : ""}`} sx={{ ...gamePanelSx, px: 1.5, py: 1, display: "flex", alignItems: "center", gap: 0.75, color: "hsl(350, 95%, 66%)" }}>
          {life.shield && <ShieldIcon sx={{ color: "common.white" }} />}
          {Array.from({ length: ROUND.hearts }, (_, index) => (index < life.hearts ? <FavoriteIcon key={index} /> : <FavoriteBorderIcon key={index} />))}
        </Box>
      </Box>

      {note && (
        <Typography role="status" variant="subtitle1" component="p" sx={{ ...inkSx, position: "absolute", left: 0, right: 0, top: { xs: 16, md: 28 }, textAlign: "center", pointerEvents: "none" }}>
          {note}
        </Typography>
      )}

      {phase === "grab" && (
        <Box sx={{ ...inkSx, position: "absolute", left: 0, right: 0, bottom: { xs: 24, md: 56 }, textAlign: "center", pointerEvents: "none" }}>
          <Typography variant="h3" component="p" sx={fine}>Giữ chuột để bám rồi leo tiếp</Typography>
          <Typography variant="body1" component="p" sx={fine}>Chuột trái là tay trái, chuột phải là tay phải. Bàn di chuột thì giữ phím A và D.</Typography>
          <Typography variant="h3" component="p" sx={coarse}>Đặt ngón tay lên mỏm đá để bám</Typography>
          <Typography variant="body1" component="p" sx={coarse}>Giữ một ngón, chạm ngón kia lên mỏm đá mới để với tới</Typography>
        </Box>
      )}

      {phase === "climb" && (
        <ButtonBase
          aria-label="Nhảy"
          onPointerDown={onJump}
          sx={{ ...inkSx, display: "none", "@media (pointer: coarse)": { display: "inline-flex" }, position: "absolute", left: "50%", bottom: 20, transform: "translateX(-50%)", width: 76, height: 76, borderRadius: "50%", border: "2px solid rgba(255,255,255,.75)", bgcolor: "rgba(5,14,26,.28)", touchAction: "none" }}
        >
          <Typography variant="subtitle2" component="span">Nhảy</Typography>
        </ButtonBase>
      )}

      {!ready && <Typography role="status" sx={{ ...inkSx, position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>Đang tải vách đá…</Typography>}
    </>
  );
}
