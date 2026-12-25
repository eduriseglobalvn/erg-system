// What a player sees over the board: money and energy, the table and whose turn it is, and the buttons of the moment.
import BoltIcon from "@mui/icons-material/Bolt";
import CasinoIcon from "@mui/icons-material/Casino";
import ShieldIcon from "@mui/icons-material/Shield";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import type { ClientMessage } from "@/features/games/game-types";
import { glassButtonSx, glassLine } from "@/features/games/teacher/host/host-styles";
import { GROUPS, LAWN, SEAT_COLORS, TILES } from "@/features/games/town/engine/town-board";
import { leastBid, MAX_ENERGY, MAX_LEVEL, rentAt, SHIELD_COST, tableClock, upgradable, upgradeCost, type TableView } from "@/features/games/town/engine/town-table";
import { BELLS, LEVELS, TOWN_NAME } from "@/features/games/town/ui/town-copy";
import { GAME_EXIT_ROOM } from "@/features/games/ui/game-exit";
import { useNow } from "@/features/games/use-now";

// Above the TanStack devtools button, as the other games.
export const stageSx = { position: "fixed", inset: 0, zIndex: 100001, overflow: "hidden", userSelect: "none", WebkitUserSelect: "none", background: LAWN } as const;

const money = (value: number) => `${value.toLocaleString("vi-VN")} xu`;
const centred = { position: "absolute", left: "50%", transform: "translateX(-50%)" } as const;
const pillSx = { ...gamePanelSx, px: 2.5, py: 1, textAlign: "center" } as const;
const smallButton = { ...glassButtonSx, minWidth: 0, px: 1.25 } as const;

/** What can stand on a bought square, by level. */
const BUILDINGS = ["", "🏪", "🏫", "🏢"] as const;
const BUILD_OFFERED_FOR = 6;
// Theme warning.light is too dark on the game's panels to read as money.
const GOLD = "#ffd95a";
const flyUp = { "@keyframes townCash": { from: { opacity: 1, transform: "translateY(0)" }, to: { opacity: 0, transform: "translateY(-28px)" } } } as const;

/** The player's money, with what it just gained or lost rising beside it. */
function Cash({ value }: { value: number }) {
  const [seen, setSeen] = useState({ value, change: 0, turn: 0 });
  if (seen.value !== value) setSeen({ value, change: value - seen.value, turn: seen.turn + 1 });
  return (
    <Typography variant="h3" component="p" aria-label={`Tiền mặt ${value} xu`} sx={{ position: "relative", display: "flex", alignItems: "center", gap: 0.75, fontVariantNumeric: "tabular-nums", color: GOLD }}>
      <span aria-hidden>🪙</span>{value.toLocaleString("vi-VN")}
      {seen.change !== 0 && (
        <Box key={seen.turn} component="span" aria-hidden sx={{ ...flyUp, position: "absolute", right: 0, top: -6, typography: "subtitle1", color: seen.change > 0 ? "#8df0a1" : "#ff9a9a", animation: "townCash 2.4s ease-out forwards", "@media (prefers-reduced-motion: reduce)": { animation: "townCash 2.4s step-end forwards" } }}>
          {seen.change > 0 ? "+" : "−"}{Math.abs(seen.change).toLocaleString("vi-VN")}
        </Box>
      )}
    </Typography>
  );
}

function Energy({ value }: { value: number }) {
  return (
    <Box component="span" role="img" aria-label={`${value} năng lượng`} sx={{ display: "inline-flex", verticalAlign: "middle" }}>
      {Array.from({ length: MAX_ENERGY }, (_, index) => <BoltIcon key={index} fontSize="small" sx={{ opacity: index < value ? 1 : 0.25 }} />)}
    </Box>
  );
}

type TownHudProps = {
  table: TableView;
  meId: string;
  /** When the table came, on this computer's clock, and whether the game clock runs: the deadlines count down from that. */
  at: number;
  running: boolean;
  /** The piece stands on the square the table is asked about. */
  arrived: boolean;
  /** Nothing can be sent now: paused or offline. */
  held: boolean;
  flat: boolean;
  /** The last things that happened, oldest first. */
  notes: readonly string[];
  act: (message: ClientMessage) => void;
  /** Clock and rank, at the top right. */
  corner?: ReactNode;
};

/** Seconds left to a deadline of the table; only this ticks, so the board and the question do not redraw with it. */
export function TableTimer({ table, at, running, deadline }: Pick<TownHudProps, "table" | "at" | "running"> & { deadline: number }) {
  return <>{Math.max(0, Math.ceil((deadline - tableClock(table, at, useNow(250), running)) / 1000))}</>;
}

export function TownHud({ table, meId, at, running, arrived, held, flat, notes, act, corner }: TownHudProps) {
  const { phase, seats, ask, auction, bell, dice } = table;
  const me = seats.find(({ id }) => id === meId);
  const active = seats.find(({ id }) => id === table.active);
  const mine = table.active === meId && !held;
  const nameOf = (id: string | null) => (id === meId ? "bạn" : (seats.find((seat) => seat.id === id)?.name ?? "bạn cùng bàn"));
  const left = (deadline: number) => <TableTimer table={table} at={at} running={running} deadline={deadline} />;
  const cash = me?.cash ?? 0;
  const energy = me?.energy ?? 0;
  const total = dice[0] + dice[1];
  const canShield = mine && (phase === "ROLL" || phase === "ROLLED") && energy >= SHIELD_COST && !me?.shield;
  // Right after buying a square, or winning it at auction, its owner chooses what stands on it; the offer goes away after a few more things happen.
  const [declined, setDeclined] = useState(-1);
  const bought = table.events.slice(-BUILD_OFFERED_FOR).findLast((event) => (event.type === "bought" || event.type === "auctioned") && event.by === meId);
  const site = bought && bought.seq !== declined ? Number(bought.tile) : -1;
  const built = table.plots[site]?.owner === meId ? table.plots[site].level : MAX_LEVEL;
  const grow = me && phase !== "AUCTION" ? upgradable(table, meId).filter((tile) => !(ask && ask.tile === tile)) : [];

  const who = mine ? "Bạn" : (active?.name ?? "Bạn cùng bàn");
  let line: ReactNode = null;
  if (phase === "ROLL") line = <>{mine ? "Tới lượt bạn" : `Lượt của ${who}`} · còn {left(table.deadline)} giây</>;
  else if (phase === "ROLLED") line = <>{who} đổ được {dice[0]} + {dice[1]} = {total}{mine && <>. Đi luôn, hay dùng năng lượng? Còn {left(table.deadline)} giây</>}</>;
  else if (phase === "FLY") line = mine ? <>Xe buýt nhanh: chọn ô muốn tới · còn {left(table.deadline)} giây</> : `${who} đang chọn ô để bay tới`;
  else if (phase === "QUESTION" && ask) line = arrived ? <>Cả bàn trả lời · {ask.answered.length}/{seats.length} bạn xong · còn {left(ask.deadline)} giây</> : `${who} tới ${TILES[ask.tile].name}`;
  else if (phase === "RESULT" && ask?.marks) line = seats.map(({ id, name }) => `${name} ${ask.marks?.[id] === undefined ? "–" : ask.marks[id] ? "✓" : "✗"}`).join(" · ");
  else if (phase === "AUCTION") line = "Đấu giá!";

  return (
    <>
      <Box sx={{ ...gamePanelSx, position: "absolute", left: 16, top: 16, px: 2, py: 1.25, minWidth: 200 }}>
        <Typography variant="caption" component="p">{TOWN_NAME} · bàn {table.no}{flat ? " · bàn 2D" : ""}</Typography>
        <Cash value={cash} />
        <Typography variant="caption" component="p">Tài sản {money(me?.worth ?? 0)}</Typography>
        <Typography variant="caption" component="p">PET <Energy value={energy} />{me?.shield ? " · đang bật khiên" : ""}</Typography>
      </Box>
      <Box sx={{ position: "absolute", right: GAME_EXIT_ROOM, top: 16, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 1 }}>
        <Box sx={{ ...gamePanelSx, px: 2, py: 1, textAlign: "right" }}>{corner}</Box>
        {bell && (
          <Box role="status" sx={{ ...gamePanelSx, px: 1.5, py: 0.75, maxWidth: 240, textAlign: "right", borderColor: "warning.light" }}>
            <Typography variant="subtitle2" component="p">🔔 {BELLS[bell.kind].name} · {left(bell.until)} giây</Typography>
            <Typography variant="caption" component="p">{BELLS[bell.kind].hint}</Typography>
          </Box>
        )}
      </Box>

      <Box component="section" aria-label="Người chơi cùng bàn" sx={{ ...gamePanelSx, position: "absolute", left: 16, bottom: 16, px: 1.5, py: 1, width: 270 }}>
        <Typography variant="subtitle2" component="h2" sx={{ borderBottom: glassLine, pb: 0.5, mb: 0.5 }}>Bàn {table.no} · lượt {table.turnNo} · tiền mặt</Typography>
        {seats.map(({ id, name, cash: theirCash, worth, online, energy: theirs }, seat) => (
          <Box key={id} aria-current={id === table.active ? "true" : undefined} sx={{ display: "flex", alignItems: "center", gap: 1, px: 0.5, py: 0.25, borderRadius: "8px", opacity: online ? 1 : 0.55, bgcolor: id === table.active ? "rgba(255,255,255,.16)" : undefined }}>
            <Box aria-hidden sx={{ flex: "none", width: 14, height: 14, borderRadius: "50%", bgcolor: SEAT_COLORS[seat % SEAT_COLORS.length], border: id === meId ? "2px solid white" : "1px solid rgba(255,255,255,.5)" }} />
            <Typography variant="body2" component="span" noWrap sx={{ flex: 1, fontWeight: id === meId ? 700 : 400 }}>{id === meId ? `${name} (bạn)` : name}{online ? "" : " · vắng"}</Typography>
            <Typography variant="caption" component="span" aria-label={`${theirs} năng lượng`}>⚡{theirs}</Typography>
            <Typography variant="body2" component="span" aria-label={`${theirCash} xu tiền mặt, tài sản ${worth} xu`} sx={{ fontVariantNumeric: "tabular-nums", color: GOLD }}>🪙 {theirCash.toLocaleString("vi-VN")}</Typography>
          </Box>
        ))}
      </Box>

      {grow.length > 0 && (
        <Box component="section" aria-label="Nâng cấp nhà" sx={{ ...gamePanelSx, position: "absolute", right: 16, bottom: 16, px: 1.5, py: 1, width: 300, maxHeight: "34vh", overflowY: "auto" }}>
          <Typography variant="subtitle2" component="h2" sx={{ borderBottom: glassLine, pb: 0.5, mb: 0.5 }}>Nâng cấp nhà của bạn</Typography>
          {grow.map((tile) => {
            const cost = upgradeCost(tile, bell?.kind);
            const level = table.plots[tile].level;
            return (
              <Box key={tile} sx={{ display: "flex", alignItems: "center", gap: 1, py: 0.25 }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" component="p" noWrap>{TILES[tile].name}: {LEVELS[level]} → {LEVELS[level + 1]}</Typography>
                  <Typography variant="caption" component="p" noWrap>tiền thuê {rentAt(tile, level)} → {rentAt(tile, level + 1)} xu</Typography>
                </Box>
                <ErgButton size="small" variant="outlined" disabled={held || cash < cost} aria-label={`Nâng ${TILES[tile].name} lên ${LEVELS[level + 1]}, giá ${cost} xu`} onClick={() => act({ type: "town.upgrade", data: { tile } })} sx={smallButton}>Nâng · {cost} xu</ErgButton>
              </Box>
            );
          })}
        </Box>
      )}

      <Box sx={{ ...centred, bottom: 20, display: "flex", flexDirection: "column", alignItems: "center", gap: 1, maxWidth: "min(46vw, 720px)" }}>
        {line && <Typography role="status" variant="subtitle1" component="p" sx={pillSx}>{line}</Typography>}
        {mine && phase === "ROLL" && (
          <ErgButton size="large" leadingIcon={<CasinoIcon />} onClick={() => act({ type: "town.roll", data: {} })} sx={{ px: 5, py: 1.25, typography: "h4", borderRadius: "999px", boxShadow: "0 6px 0 rgba(12,20,44,.45)" }}>Đổ xúc xắc</ErgButton>
        )}
        {mine && phase === "ROLLED" && (
          <Box sx={{ ...pillSx, display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 1 }}>
            <ErgButton autoFocus onClick={() => act({ type: "town.go", data: { nudge: 0 } })}>Đi {total} ô</ErgButton>
            <ErgButton variant="outlined" disabled={table.rerolled || energy < 1} onClick={() => act({ type: "town.reroll", data: {} })} sx={glassButtonSx}>Đổ lại ⚡</ErgButton>
            <Box role="group" aria-label="Nhích thêm hoặc lùi, tốn 1 năng lượng" sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <Typography variant="caption" component="span">Nhích ⚡</Typography>
              {[-3, -2, -1, 1, 2, 3].map((nudge) => (
                <ErgButton key={nudge} size="small" variant="outlined" disabled={energy < 1 || total + nudge < 1} aria-label={`Đi ${total + nudge} ô`} onClick={() => act({ type: "town.go", data: { nudge } })} sx={smallButton}>{nudge > 0 ? `+${nudge}` : nudge}</ErgButton>
              ))}
            </Box>
          </Box>
        )}
        {canShield && <ErgButton size="small" variant="outlined" leadingIcon={<ShieldIcon />} onClick={() => act({ type: "town.shield", data: {} })} sx={{ ...glassButtonSx, bgcolor: "rgba(22,36,74,.8)" }}>Bật khiên chặn tiền thuê ({SHIELD_COST} ⚡)</ErgButton>}
        {mine && phase === "ROLL" && <Typography variant="caption" sx={{ color: "common.white", textShadow: "0 1px 4px rgba(0,0,0,.6)" }}>Phím Space cũng đổ được</Typography>}
      </Box>

      {notes.length > 0 && (
        <Box role="log" aria-label="Vừa xảy ra" sx={{ ...gamePanelSx, ...centred, top: 16, px: 2.5, py: 0.75, maxWidth: "min(46vw, 720px)", textAlign: "center" }}>
          {notes.map((note, index) => <Typography key={`${index}-${note}`} variant={index === notes.length - 1 ? "subtitle1" : "caption"} component="p" sx={{ opacity: index === notes.length - 1 ? 1 : 0.75 }}>{note}</Typography>)}
        </Box>
      )}

      {built < MAX_LEVEL && phase !== "AUCTION" && (() => {
        const cost = upgradeCost(site, bell?.kind);
        return (
          <Box role="dialog" aria-label={`Chọn công trình cho ${TILES[site].name}`} sx={{ ...gamePanelSx, ...centred, bottom: 96, width: "min(560px, 92vw)", p: 1.5, textAlign: "center" }}>
            <Typography variant="subtitle1" component="h2" sx={{ mb: 1 }}>{TILES[site].name} là của bạn! Xây gì ở đây?</Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1 }}>
              {[1, 2, 3].map((level) => {
                const pay = (level - built) * cost;
                return (
                  <ErgButton key={level} variant={level === built ? "contained" : "outlined"} disabled={held || (level > built && cash < pay) || level < built} onClick={() => {
                    for (let more = built; more < level; more += 1) act({ type: "town.upgrade", data: { tile: site } });
                    setDeclined(bought?.seq ?? -1);
                  }} sx={{ ...(level === built ? {} : glassButtonSx), flexDirection: "column", py: 1, lineHeight: 1.3 }}>
                    <Box component="span" aria-hidden sx={{ typography: "h2", lineHeight: 1.1 }}>{BUILDINGS[level]}</Box>
                    <span>{LEVELS[level]}</span>
                    <Typography variant="caption" component="span">{level <= built ? "đã có" : `thêm ${money(pay)}`}</Typography>
                    <Typography variant="caption" component="span">thuê {money(rentAt(site, level))}</Typography>
                  </ErgButton>
                );
              })}
            </Box>
            <Typography variant="caption" component="p" sx={{ mt: 0.75 }}>Tiền thuê là số xu bạn khác mất khi ghé ô này. Chưa đủ tiền thì nâng cấp sau ở bảng "Nâng cấp nhà".</Typography>
          </Box>
        );
      })()}

      {mine && phase === "FLY" && (
        <Box role="dialog" aria-label="Chọn ô để bay tới" sx={{ ...gamePanelSx, ...centred, top: "50%", transform: "translate(-50%, -50%)", width: "min(720px, 92vw)", p: 2 }}>
          <Typography variant="h4" component="h2" sx={{ mb: 1, textAlign: "center" }}>Xe buýt nhanh: bạn muốn tới ô nào?</Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 0.75 }}>
            {TILES.map((tile, index) => tile.kind !== "express" && (
              <ErgButton key={index} size="small" variant="outlined" onClick={() => act({ type: "town.fly", data: { tile: index } })} sx={{ ...smallButton, justifyContent: "flex-start", borderLeft: tile.group ? `6px solid ${GROUPS[tile.group].color}` : undefined }}>
                <Typography variant="caption" component="span" noWrap>{tile.name}{table.plots[index] ? ` · ${nameOf(table.plots[index].owner)}` : ""}</Typography>
              </ErgButton>
            ))}
          </Box>
        </Box>
      )}

      {phase === "AUCTION" && auction && (() => {
        const least = leastBid(auction);
        const tile = TILES[auction.tile];
        return (
          <Box role="dialog" aria-label={`Đấu giá ${tile.name}`} sx={{ ...gamePanelSx, ...centred, top: "50%", transform: "translate(-50%, -50%)", width: 380, overflow: "hidden", textAlign: "center" }}>
            <Typography variant="subtitle2" component="p" sx={{ bgcolor: tile.group ? GROUPS[tile.group].color : "primary.main", py: 0.75 }}>Đấu giá · còn {left(auction.deadline)} giây</Typography>
            <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1 }}>
              <Typography variant="h3" component="h2">{tile.name}</Typography>
              <Typography variant="body1">{auction.bidder ? `${auction.bidder === meId ? "Bạn" : nameOf(auction.bidder)} đang trả ${money(auction.bid)}` : `Giá khởi điểm ${money(auction.bid)} (giá gốc ${money(tile.price ?? 0)})`}</Typography>
              <Typography variant="body2">Bạn đang có {money(cash)}. Hết giờ, ai trả cao nhất được ô này.</Typography>
              <Box sx={{ display: "flex", gap: 1, mt: 0.5 }}>
                {[0, 20, 50].map((more) => (
                  <ErgButton key={more} variant={more === 0 ? "contained" : "outlined"} disabled={held || auction.bidder === meId || cash < least + more} onClick={() => act({ type: "town.bid", data: { amount: least + more } })} sx={more === 0 ? { flex: 1.4 } : { ...glassButtonSx, flex: 1 }}>Trả {least + more}</ErgButton>
                ))}
              </Box>
            </Box>
          </Box>
        );
      })()}
    </>
  );
}
