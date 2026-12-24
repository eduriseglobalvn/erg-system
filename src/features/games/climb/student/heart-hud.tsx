// The hearts of the HUD, and a short note when the player touches a heart on the map.
import ShieldIcon from "@mui/icons-material/Shield";
import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";
import Typography from "@mui/material/Typography";

import heartUrl from "@/features/games/climb/assets/shared/heart.webp";
import { ROUND } from "@/features/games/climb/engine/climb-rounds";

/** `no` counts the touches: the same note twice in a row plays again. */
export type HeartNote = { taken: boolean; no: number };

const pulse = keyframes`50% { transform: scale(1.7); }`;
const rise = keyframes`from { opacity: 0; transform: translateY(8px); }`;
const still = { "@media (prefers-reduced-motion: reduce)": { animation: "none" } } as const;

export function HeartHud({ hearts, shield, note }: { hearts: number; shield: boolean; note: HeartNote | null }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.5 }}>
      <Box role="img" aria-label={`Còn ${hearts} trên ${ROUND.hearts} tim${shield ? ", có khiên" : ""}`} sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
        {Array.from({ length: ROUND.hearts }, (_, index) => {
          const filled = Boolean(note?.taken) && index === hearts - 1;
          return (
            <Box
              key={filled ? `filled-${note?.no}` : index}
              component="img"
              src={heartUrl}
              alt=""
              data-filled={filled || undefined}
              sx={(theme) => ({ width: 26, transition: "filter .35s ease-out, transform .35s ease-out", transform: index < hearts ? "none" : "scale(.82)", filter: index < hearts ? "none" : "grayscale(1) brightness(.55)", ...(filled && { animation: `${pulse} ${theme.transitions.duration.complex}ms ease-out`, ...still }) })}
            />
          );
        })}
        {shield && <ShieldIcon fontSize="small" />}
      </Box>
      {note && (
        <Typography key={note.no} role="status" variant="subtitle2" component="span" sx={(theme) => ({ whiteSpace: "nowrap", animation: `${rise} ${theme.transitions.duration.standard}ms ease-out`, ...still })}>
          {note.taken ? "+1 tim" : `Đủ ${ROUND.hearts} tim`}
        </Typography>
      )}
    </Box>
  );
}
