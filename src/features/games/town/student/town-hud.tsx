// What a player sees over the board: money, the table, the dice button, and the offer of a free plot.
import CasinoIcon from "@mui/icons-material/Casino";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { glassButtonSx, glassLine } from "@/features/games/teacher/host/host-styles";
import { GROUPS, LAWN, SEAT_COLORS, TILES } from "@/features/games/town/engine/town-board";
import { rentOf } from "@/features/games/town/engine/town-table";
import { TOWN_NAME } from "@/features/games/town/ui/town-copy";
import { GAME_EXIT_ROOM } from "@/features/games/ui/game-exit";

// Above the TanStack devtools button, as the other games.
export const stageSx = { position: "fixed", inset: 0, zIndex: 100001, overflow: "hidden", userSelect: "none", WebkitUserSelect: "none", background: LAWN } as const;

export type HudSeat = { id: string; name: string; seat: number; worth: number; online: boolean; me: boolean };

const money = (value: number) => `${value.toLocaleString("vi-VN")} xu`;

function Offer({ tile, cash, onBuy, onSkip }: { tile: number; cash: number; onBuy: () => void; onSkip: () => void }) {
  const { name, group, price = 0 } = TILES[tile];
  const subject = group ? GROUPS[group] : null;
  return (
    <Box role="dialog" aria-label={`Mua ${name}`} sx={{ ...gamePanelSx, position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", width: 340, overflow: "hidden", textAlign: "center" }}>
      <Typography variant="subtitle2" component="p" sx={{ bgcolor: subject?.color, py: 0.75 }}>{subject?.name}</Typography>
      <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1 }}>
        <Typography variant="h3" component="h2">{name}</Typography>
        <Typography variant="body1">Giá {money(price)} · tiền thuê {money(rentOf(tile, {}))}</Typography>
        <Typography variant="body2">Bạn đang có {money(cash)}. Trả lời đúng 1 câu là mua được.</Typography>
        <Box sx={{ display: "flex", gap: 1.5, mt: 1 }}>
          <ErgButton variant="outlined" onClick={onSkip} sx={{ ...glassButtonSx, flex: 1 }}>Bỏ qua</ErgButton>
          <ErgButton autoFocus onClick={onBuy} sx={{ flex: 1.4 }}>Trả lời để mua</ErgButton>
        </Box>
      </Box>
    </Box>
  );
}

type TownHudProps = {
  cash: number;
  worth: number;
  plots: number;
  /** The players of the table, in the order of their seats; one entry when playing alone. */
  seats: readonly HudSeat[];
  table: number | null;
  /** One line about what just happened. */
  note: string | null;
  /** The square offered for sale, or null. */
  offer: number | null;
  canRoll: boolean;
  /** Why the dice wait, shown on the button. */
  rollLabel: string;
  flat: boolean;
  onRoll: () => void;
  onOffer: (buy: boolean) => void;
  /** Clock and rank, at the top right. */
  corner?: ReactNode;
};

export function TownHud({ cash, worth, plots, seats, table, note, offer, canRoll, rollLabel, flat, onRoll, onOffer, corner }: TownHudProps) {
  return (
    <>
      <Box sx={{ ...gamePanelSx, position: "absolute", left: 16, top: 16, px: 2, py: 1.25, minWidth: 190 }}>
        <Typography variant="caption" component="p">{TOWN_NAME}{flat ? " · bàn 2D" : ""}</Typography>
        <Typography variant="h4" component="p" aria-label={`Tiền mặt ${cash} xu`} sx={{ fontVariantNumeric: "tabular-nums" }}>{money(cash)}</Typography>
        <Typography variant="caption" component="p">Tài sản {money(worth)} · {plots} ô đất</Typography>
      </Box>
      <Box sx={{ ...gamePanelSx, position: "absolute", right: GAME_EXIT_ROOM, top: 16, px: 2, py: 1, textAlign: "right" }}>{corner}</Box>

      <Box component="section" aria-label="Người chơi cùng bàn" sx={{ ...gamePanelSx, position: "absolute", left: 16, bottom: 16, px: 1.5, py: 1, width: 230 }}>
        <Typography variant="subtitle2" component="h2" sx={{ borderBottom: glassLine, pb: 0.5, mb: 0.5 }}>{table === null ? "Chơi đơn" : `Bàn ${table}`}</Typography>
        {seats.map(({ id, name, seat, worth: theirs, online, me }) => (
          <Box key={id} sx={{ display: "flex", alignItems: "center", gap: 1, py: 0.25, opacity: online ? 1 : 0.55 }}>
            <Box aria-hidden sx={{ flex: "none", width: 14, height: 14, borderRadius: "50%", bgcolor: SEAT_COLORS[seat % SEAT_COLORS.length], border: me ? "2px solid white" : "1px solid rgba(255,255,255,.5)" }} />
            <Typography variant="body2" component="span" noWrap sx={{ flex: 1, fontWeight: me ? 700 : 400 }}>{me ? `${name} (bạn)` : name}{online ? "" : " · vắng"}</Typography>
            <Typography variant="body2" component="span" sx={{ fontVariantNumeric: "tabular-nums" }}>{theirs.toLocaleString("vi-VN")}</Typography>
          </Box>
        ))}
      </Box>

      <Box sx={{ position: "absolute", left: "50%", bottom: 20, transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 0.75 }}>
        <ErgButton size="large" disabled={!canRoll} leadingIcon={<CasinoIcon />} onClick={onRoll} sx={{ px: 5, py: 1.25, typography: "h4", borderRadius: "999px", boxShadow: "0 6px 0 rgba(12,20,44,.45)", "&.Mui-disabled": { color: "rgba(255,255,255,.75)", bgcolor: "rgba(22,36,74,.8)" } }}>{rollLabel}</ErgButton>
        <Typography variant="caption" sx={{ color: "common.white", textShadow: "0 1px 4px rgba(0,0,0,.6)" }}>Phím Space cũng đổ được</Typography>
      </Box>

      {note && <Typography role="status" variant="subtitle1" component="p" sx={{ ...gamePanelSx, position: "absolute", left: "50%", top: 16, transform: "translateX(-50%)", px: 2.5, py: 0.75, maxWidth: "min(52vw, 760px)", textAlign: "center" }}>{note}</Typography>}
      {offer !== null && <Offer tile={offer} cash={cash} onBuy={() => onOffer(true)} onSkip={() => onOffer(false)} />}
    </>
  );
}
