// The small pieces every screen over the board is made of: panels, coins, PET portraits, the clock of the table.
import BoltIcon from "@mui/icons-material/Bolt";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { SxProps, Theme } from "@mui/material/styles";
import { useState, type ReactNode } from "react";

import type { ClientMessage } from "@/features/games/game-types";
import { GROUPS, SEAT_COLORS, TABLE, TILES, type GroupId } from "@/features/games/town/engine/town-board";
import { PIPS } from "@/features/games/town/engine/town-draw";
import { SPARE_PETS } from "@/features/games/town/engine/town-stage";
import { MAX_ENERGY, squaresOf, tableClock, type Seat, type TableView } from "@/features/games/town/engine/town-table";
import { useNow } from "@/features/games/use-now";

// Above the TanStack devtools button, as the other games.
export const stageSx = { position: "fixed", inset: 0, zIndex: 100001, overflow: "hidden", userSelect: "none", WebkitUserSelect: "none", background: TABLE } as const;

export const GOLD = "rgba(255,217,90,1)";
export const NIGHT = "rgba(12,24,48,1)";
export const GOOD = "rgba(123,224,160,1)";
export const BAD = "rgba(255,157,138,1)";
export const SOFT = "rgba(188,208,238,1)";
export const panelSx = {
  borderRadius: "18px", border: "1.5px solid rgba(255,255,255,.16)", color: "common.white",
  background: "linear-gradient(180deg, rgba(30,52,92,.96), rgba(12,24,48,.96))", boxShadow: "0 10px 26px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.14)",
} as const;
export const pillSx = { borderRadius: "999px", px: 1.25, py: 0.25, whiteSpace: "nowrap", typography: "caption", fontWeight: "bold" } as const;

export const count = (value: number) => value.toLocaleString("vi-VN");
export const money = (value: number) => `${count(value)} xu`;
export const seatColor = (seat: number) => SEAT_COLORS[seat % SEAT_COLORS.length];
const PET_ART = /^[a-z0-9]{1,24}$/;
/** The PET a seat plays with: the player's own, or a spare one. */
export const petOf = ({ pet }: Pick<Seat, "pet">, seat: number) => (pet && PET_ART.test(pet) ? pet : SPARE_PETS[seat % SPARE_PETS.length]);

/** What every screen over the board is given. */
export type TableProps = {
  table: TableView;
  meId: string;
  /** When the table came, on this computer's clock, and whether the game clock runs: the deadlines count down from that. */
  at: number;
  running: boolean;
  /** Nothing can be sent now: paused or offline. */
  held: boolean;
  act: (message: ClientMessage) => void;
};

export const nameIn = (table: TableView, meId: string) => (id: string) => (id === meId ? "Bạn" : (table.seats.find((seat) => seat.id === id)?.name ?? "Bạn cùng bàn"));

/** Ms left to a deadline of the table; only what calls this ticks, so the board and the question do not redraw with it. */
export const useLeft = ({ table, at, running }: Pick<TableProps, "table" | "at" | "running">, deadline: number) => Math.max(0, deadline - tableClock(table, at, useNow(200), running));

export function Seconds({ deadline, ...clock }: Pick<TableProps, "table" | "at" | "running"> & { deadline: number }) {
  return <>{Math.ceil(useLeft(clock, deadline) / 1000)}</>;
}

/** A gold ring that runs out with the time. */
export function TimeRing({ deadline, total, size, children, ...clock }: Pick<TableProps, "table" | "at" | "running"> & { deadline: number; total: number; size: number; children: ReactNode }) {
  const part = Math.min(100, (useLeft(clock, deadline) / total) * 100);
  return <Box style={{ background: `conic-gradient(${GOLD} 0 ${part}%, rgba(255,255,255,.18) 0)` }} sx={{ flex: "none", width: size, height: size, p: "6px", boxSizing: "border-box", borderRadius: "50%", display: "grid", placeItems: "center" }}>{children}</Box>;
}

export const Coin = ({ size = 18 }: { size?: number }) => (
  <Box component="span" aria-hidden sx={{ flex: "none", display: "inline-block", width: size, height: size, borderRadius: "50%", border: "2px solid rgba(168,105,10,1)", background: "radial-gradient(circle at 35% 30%, rgba(255,246,184,1), rgba(255,201,60,1) 55%, rgba(220,147,12,1))", boxShadow: "0 1px 2px rgba(0,0,0,.4)" }} />
);

const flyUp = { "@keyframes townCash": { from: { opacity: 1, transform: "translateY(0)" }, to: { opacity: 0, transform: "translateY(-28px)" } } } as const;

/** The player's money, with what it just gained or lost rising beside it. */
export function Cash({ value }: { value: number }) {
  const [seen, setSeen] = useState({ value, change: 0, turn: 0 });
  if (seen.value !== value) setSeen({ value, change: value - seen.value, turn: seen.turn + 1 });
  return (
    <Typography variant="h3" component="p" aria-label={`Tiền mặt ${value} xu`} sx={{ position: "relative", width: "max-content", display: "flex", alignItems: "center", gap: 0.75, lineHeight: 1.1, fontVariantNumeric: "tabular-nums", color: GOLD, textShadow: "0 2px 0 rgba(0,0,0,.35)" }}>
      <Coin size={22} />{count(value)}
      {seen.change !== 0 && (
        <Box key={seen.turn} component="span" aria-hidden sx={{ ...flyUp, position: "absolute", left: "100%", ml: 1, top: 0, typography: "subtitle1", color: seen.change > 0 ? GOOD : BAD, animation: "townCash 2.4s ease-out forwards", "@media (prefers-reduced-motion: reduce)": { animation: "townCash 2.4s step-end forwards" } }}>
          {seen.change > 0 ? "+" : "−"}{count(Math.abs(seen.change))}
        </Box>
      )}
    </Typography>
  );
}

export function Energy({ value }: { value: number }) {
  return (
    <Box component="span" role="img" aria-label={`${value} năng lượng`} sx={{ display: "inline-flex", color: "rgba(127,227,255,1)" }}>
      {Array.from({ length: MAX_ENERGY }, (_, index) => <BoltIcon key={index} sx={{ width: 15, height: 15, opacity: index < value ? 1 : 0.28 }} />)}
    </Box>
  );
}

export const Avatar = ({ pet, color, size }: { pet: string; color: string; size: number }) => (
  <Box component="span" aria-hidden sx={{ flex: "none", width: size, height: size, p: "3px", boxSizing: "border-box", borderRadius: "50%", background: `linear-gradient(140deg, white, ${color} 45%, ${color})`, boxShadow: "0 4px 10px rgba(0,0,0,.4)" }}>
    <Box component="span" sx={{ display: "block", width: "100%", height: "100%", borderRadius: "50%", overflow: "hidden", background: "radial-gradient(circle at 50% 30%, rgba(234,244,255,1), rgba(185,212,242,1))" }}>
      <Box component="img" src={`${import.meta.env.BASE_URL}pets3d/${pet}.webp`} alt="" sx={{ display: "block", width: "124%", height: "124%", maxWidth: "none", objectFit: "contain", m: "-4% 0 0 -12%" }} />
    </Box>
  </Box>
);

/** The groups a player holds: lit with one square of it, ringed with all of them. */
export function GroupPips({ table, id, size }: { table: TableView; id: string; size: number }) {
  const own = squaresOf(table, id);
  const groups = (Object.keys(GROUPS) as unknown as GroupId[]).map((key) => Number(key) as GroupId);
  const held = (group: GroupId) => own.filter((tile) => TILES[tile].group === group).length;
  const all = (group: GroupId) => TILES.filter((tile) => tile.group === group).length;
  const label = groups.filter((group) => held(group) > 0).map((group) => `${GROUPS[group].name} ${held(group)}/${all(group)}`).join(", ");
  return (
    <Box role="img" aria-label={label ? `Nhóm đang giữ: ${label}` : "Chưa giữ nhóm nào"} title={label} sx={{ display: "flex", gap: "3px" }}>
      {groups.map((group) => <Box key={group} component="span" sx={{ width: size, height: size, borderRadius: "3px", bgcolor: GROUPS[group].color, opacity: held(group) > 0 ? 1 : 0.22, boxShadow: held(group) === all(group) ? `0 0 0 1.5px ${GOLD}` : "none" }} />)}
    </Box>
  );
}

/** A die lying in the round button. */
export const Die = ({ value, size, turn = 0 }: { value: number; size: number; turn?: number }) => (
  <Box component="span" aria-hidden sx={{ width: size, height: size, p: `${size * 0.14}px`, boxSizing: "border-box", borderRadius: `${size * 0.26}px`, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gridTemplateRows: "repeat(3, 1fr)", placeItems: "center", background: "linear-gradient(180deg, white, rgba(230,237,247,1))", boxShadow: "0 3px 6px rgba(0,0,0,.35)", transform: `rotate(${turn}deg)` }}>
    {Array.from({ length: 9 }, (_, place) => <Box key={place} component="span" sx={{ width: size * 0.17, height: size * 0.17, borderRadius: "50%", bgcolor: PIPS[value]?.includes(place) ? NIGHT : "transparent" }} />)}
  </Box>
);

/** A white card in the middle of the board, for something to read or to choose. */
export function Sheet({ label, width, left, children, sx }: { label: string; width: number; left: number; children: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Box sx={{ position: "absolute", left, right: 0, top: 0, bottom: 0, display: "grid", placeItems: "center", p: 1.5, pointerEvents: "none" }}>
      <Box role="dialog" aria-label={label} sx={[{ pointerEvents: "auto", width: `min(${width}px, 100%)`, maxHeight: "100%", overflowY: "auto", boxSizing: "border-box", p: 2.5, borderRadius: "20px", bgcolor: "background.paper", color: "text.primary", boxShadow: "0 18px 50px rgba(6,14,30,.55)", display: "flex", flexDirection: "column", gap: 1.25 }, ...(Array.isArray(sx) ? sx : [sx])] as SxProps<Theme>}>{children}</Box>
    </Box>
  );
}

/** A square by its name, with the colour of its group and whose it is. */
export function SquareName({ tile, children }: { tile: number; children?: ReactNode }) {
  const { group, name } = TILES[tile];
  return (
    <Box component="span" sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0, textAlign: "left" }}>
      <Box component="span" aria-hidden sx={{ flex: "none", width: 8, height: 22, borderRadius: "3px", bgcolor: group ? GROUPS[group].color : "grey.500" }} />
      <Box component="span" sx={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}{children}</Box>
    </Box>
  );
}
