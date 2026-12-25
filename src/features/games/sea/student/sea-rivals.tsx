// Everybody else of the group as small cards: whose sea the player looks at, and what is known of each of them.
import DirectionsBoatIcon from "@mui/icons-material/DirectionsBoat";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { CHEST, HIT, ROCK, isDown, type SeaRival, type SeaView } from "@/features/games/sea/engine/sea-view";
import { PetBubble } from "@/features/games/sea/student/pet-talk";
import { PetFace } from "@/features/games/sea/student/sea-pets";

const GOLD = "hsl(46, 100%, 62%)";

/** The rival's whole sea in small: hits, misses and the ships that are down. */
function MiniSea({ side, rival }: { side: number; rival: SeaRival }) {
  const down = new Set(rival.sunk.flat());
  return (
    <Box component="svg" viewBox={`0 0 ${side} ${side}`} aria-hidden sx={{ width: 58, height: 58, flex: "none", borderRadius: "6px", background: "linear-gradient(hsl(190, 75%, 46%), hsl(206, 80%, 32%))" }}>
      {rival.shot.map((mark, cell) => mark !== 0 && <rect key={cell} x={(cell % side) + 0.1} y={Math.floor(cell / side) + 0.1} width={0.8} height={0.8} rx={0.2} fill={down.has(cell) ? "hsl(215, 20%, 22%)" : mark === HIT ? "hsl(14, 96%, 56%)" : mark === ROCK ? "hsl(28, 22%, 34%)" : mark === CHEST ? GOLD : "rgba(255,255,255,.75)"} />)}
    </Box>
  );
}

export function SeaRivals({ view, target, talk, onChoose }: { view: SeaView; target: SeaRival; /** What the PET of one of them says now. */ talk: { id: string; words: string } | null; onChoose: (id: string) => void }) {
  const many = view.rivals.length > 1;
  return (
    <Box role="group" aria-label={many ? "Chọn đối thủ để bắn" : "Đối thủ của bạn"} sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
      {view.rivals.map((rival, index) => {
        const [on, down] = [rival.id === target.id, isDown(rival)];
        const name = rival.name || "Máy";
        return (
          <Box key={rival.id} sx={{ position: "relative", minWidth: 0, display: "flex" }}>
            {talk?.id === rival.id && <PetBubble words={talk.words} end />}
            <ButtonBase
              disabled={!many}
              aria-pressed={many ? on : undefined}
              aria-label={`${name}: ${rival.score} điểm, đã chìm ${rival.sunk.length} trên ${view.sizes.length} tàu${rival.online ? "" : ", đang vắng"}`}
              onClick={() => onChoose(rival.id)}
              sx={{ ...gamePanelSx, p: 1, gap: 1, minWidth: 0, justifyContent: "flex-start", textAlign: "left", opacity: rival.online ? 1 : 0.6, ...(on && many && { borderColor: GOLD, boxShadow: `0 0 0 2px ${GOLD}, 0 8px 18px rgba(10,16,40,.4)` }), "&.Mui-focusVisible": { outline: "3px solid white" } }}
            >
              {many ? <MiniSea side={view.side} rival={rival} /> : <PetFace look={rival.pet} size={54} />}
              <Box sx={{ minWidth: 0, width: many ? 86 : 130 }}>
                <Typography variant="subtitle2" component="p" noWrap>{many && `${index + 1}. `}{name}</Typography>
                <Typography variant="caption" component="p" noWrap sx={{ fontVariantNumeric: "tabular-nums" }}>{rival.score} điểm{rival.online ? "" : " · vắng"}</Typography>
                <Box aria-hidden sx={{ display: "flex" }}>
                  {Array.from({ length: view.sizes.length }, (_, no) => <DirectionsBoatIcon key={no} fontSize="small" sx={{ opacity: no < view.sizes.length - rival.sunk.length ? 1 : 0.22 }} />)}
                </Box>
                {down && <Typography variant="caption" component="p" noWrap>Hết tàu rồi!</Typography>}
              </Box>
            </ButtonBase>
          </Box>
        );
      })}
    </Box>
  );
}
