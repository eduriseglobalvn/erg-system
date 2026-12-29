// What a player sees beside the board: their money, the table, where the round stands, their cards and the button of the
// moment. All in one column at the left, so nothing lies on the board; a phone gets the same pieces around it.
import CasinoIcon from "@mui/icons-material/Casino";
import ShieldIcon from "@mui/icons-material/Shield";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { glassButtonSx } from "@/features/games/teacher/host/host-styles";
import type { HandCard } from "@/features/games/town/engine/town-board";
import { setSoundOn, soundOn, wakeSound } from "@/features/games/town/engine/town-sound";
import { FREE_STREAK, PHASE_MS, SHIELD_COST, WRONGS_TO_DETENTION, type Seat, type TableView } from "@/features/games/town/engine/town-table";
import { COLUMN, type TownLayout } from "@/features/games/town/student/town-layout";
import { Avatar, BAD, Cash, Coin, count, Die, Energy, GOLD, GOOD, GroupPips, NIGHT, panelSx, petOf, pillSx, seatColor, Seconds, SOFT, TimeRing, type TableProps } from "@/features/games/town/student/town-parts";
import { BELLS, HAND } from "@/features/games/town/ui/town-copy";
import { GAME_EXIT_ROOM } from "@/features/games/ui/game-exit";

const STEPS = ["Đổ", "Đi", "Trả lời", "Kết quả"] as const;
const STEP_OF: Record<TableView["phase"], number> = { ROLL: 0, ROLLED: 0, WALK: 1, QUESTION: 2, RESULT: 3, DEAL: 3, AUCTION: 3 };

/** What a player is doing now, in two or three words. */
function doing({ phase }: TableView, seat: Seat): { text: string; color: string } {
  if (!seat.online) return { text: "Vắng", color: SOFT };
  if (phase === "RESULT" && seat.right !== null) return seat.right ? { text: "Đúng", color: GOOD } : { text: "Sai", color: BAD };
  if (phase === "DEAL" && seat.choosing) return { text: "Đang chọn", color: GOLD };
  if (seat.detained) return { text: "Phòng giám thị", color: BAD };
  if (phase === "ROLL" || phase === "ROLLED") return seat.set ? { text: `Đi ${seat.steps} ô`, color: GOOD } : { text: "Đang đổ…", color: GOLD };
  if (phase === "WALK") return seat.flying ? { text: "Chọn ô…", color: GOLD } : { text: `Đi ${seat.steps} ô`, color: GOOD };
  if (phase === "QUESTION") return seat.answered ? { text: "Xong", color: GOOD } : { text: "Đang nghĩ…", color: GOLD };
  return { text: "Chờ", color: SOFT };
}

/** How near detention is: wrong answers in a row, or the right ones that open it. */
function Streak({ seat }: { seat: Seat }) {
  const [done, of, color] = seat.detained ? [seat.freeStreak, FREE_STREAK, GOOD] : [seat.wrongs, WRONGS_TO_DETENTION, BAD];
  return (
    <Box title={seat.detained ? "Đúng đủ thì được ra khỏi phòng giám thị" : "Sai đủ 6 câu liền thì vào phòng giám thị"} sx={{ display: "flex", alignItems: "center", gap: 0.75, color, whiteSpace: "nowrap" }}>
      <Typography variant="caption" component="span" sx={{ fontWeight: "bold" }}>{seat.detained ? "Đúng" : "Sai"} {done}/{of}</Typography>
    </Box>
  );
}

function MyCard({ table, me, seat, small }: { table: TableView; me: Seat; seat: number; small: boolean }) {
  return (
    <Box component="section" aria-label="Của bạn" sx={{ ...panelSx, borderRadius: "18px", p: 0.75, pr: 1.25, pointerEvents: "auto" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Avatar pet={petOf(me, seat)} color={seatColor(seat)} size={small ? 44 : 50} />
        <Box sx={{ minWidth: 0 }}>
          <Cash value={me.cash} />
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
            <Typography variant="caption" component="span" sx={{ color: SOFT, whiteSpace: "nowrap" }}>Tài sản {count(me.worth)}</Typography>
            <Energy value={me.energy} />
            {me.shield && <ShieldIcon role="img" aria-label="Đang bật khiên" sx={{ width: 15, height: 15, color: GOOD }} />}
          </Box>
        </Box>
      </Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, mt: 0.5 }}>
        <GroupPips table={table} id={me.id} size={small ? 8 : 10} />
        <Streak seat={me} />
      </Box>
    </Box>
  );
}

function Opponent({ table, seat, index, small }: { table: TableView; seat: Seat; index: number; small: boolean }) {
  const { text, color } = doing(table, seat);
  if (small) {
    return (
      <Box aria-label={`${seat.name}: ${seat.cash} xu, ${text}`} sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0.25, flex: 1, minWidth: 0 }}>
        <Avatar pet={petOf(seat, index)} color={seatColor(index)} size={34} />
        <Typography variant="caption" component="span" sx={{ color: GOLD, lineHeight: 1.1, textShadow: "0 1px 3px rgba(0,0,0,.7)" }}>{count(seat.cash)}</Typography>
        <Typography variant="caption" component="span" sx={{ color, lineHeight: 1.1, textAlign: "center", textShadow: "0 1px 3px rgba(0,0,0,.7)" }}>{text}</Typography>
      </Box>
    );
  }
  return (
    <Box aria-label={`${seat.name}: ${seat.cash} xu tiền mặt, tài sản ${seat.worth} xu, ${text}`} sx={{ ...panelSx, borderRadius: "999px", display: "flex", alignItems: "center", gap: 0.75, p: "4px 8px 4px 4px", opacity: seat.online ? 1 : 0.6 }}>
      <Avatar pet={petOf(seat, index)} color={seatColor(index)} size={36} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" component="p" noWrap sx={{ fontWeight: "bold", lineHeight: 1.2 }}>{seat.name}</Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, color: GOLD }}><Coin size={12} /><Typography variant="caption" component="span" sx={{ fontWeight: "bold", fontVariantNumeric: "tabular-nums", lineHeight: 1.3 }}>{count(seat.cash)}</Typography></Box>
        <GroupPips table={table} id={seat.id} size={6} />
      </Box>
      <Box component="span" sx={{ ...pillSx, px: 0.9, py: 0, bgcolor: color, color: NIGHT }}>{text}</Box>
    </Box>
  );
}

/** Which round it is, where in it the table stands, and the seconds left for that. */
function RoundBar({ small, ...clock }: Pick<TableProps, "table" | "at" | "running"> & { small: boolean }) {
  const { table } = clock;
  const deadline = table.phase === "AUCTION" && table.auction ? table.auction.deadline : table.deadline;
  const step = STEP_OF[table.phase];
  return (
    <Box component="section" aria-label="Vòng chơi" sx={{ ...panelSx, display: "flex", alignItems: "center", gap: 1, p: "6px 8px 6px 6px" }}>
      <TimeRing {...clock} deadline={deadline} total={PHASE_MS[table.phase]} size={42}>
        <Typography role="timer" aria-label="Giây còn lại" variant="subtitle1" component="span" sx={{ width: 30, height: 30, borderRadius: "50%", bgcolor: NIGHT, display: "grid", placeItems: "center", fontVariantNumeric: "tabular-nums" }}><Seconds {...clock} deadline={deadline} /></Typography>
      </TimeRing>
      <Box sx={{ minWidth: 0 }}>
        <Typography role="status" variant="caption" component="p" noWrap sx={{ fontWeight: "bold", color: SOFT }}>Vòng {table.round}{small ? "" : ` · bàn ${table.no}`}</Typography>
        <Typography variant="subtitle2" component="p" noWrap sx={{ color: GOLD, lineHeight: 1.2 }}>{table.phase === "AUCTION" ? "Đấu giá" : STEPS[step]}</Typography>
        {!small && <Box aria-hidden sx={{ display: "flex", gap: "3px", mt: 0.5 }}>{STEPS.map((name, index) => <Box key={name} sx={{ width: 24, height: 4, borderRadius: "2px", bgcolor: index <= step ? GOLD : "rgba(255,255,255,.18)" }} />)}</Box>}
      </Box>
    </Box>
  );
}

/** The cards in the hand; what one does is said on it, and again before it is played. */
function Hand({ table, ready, small, onPlay }: { table: TableView; ready: boolean; small: boolean; onPlay: (card: HandCard) => void }) {
  return table.hand.map((card, index) => {
    const { name, short, text, icon, color } = HAND[card];
    const usable = ready && card !== "PARDON";
    return (
      <ButtonBase
        key={`${card}-${index}`} disabled={!usable} onClick={() => onPlay(card)} aria-label={`Dùng thẻ ${name}: ${text}`}
        sx={{
          alignItems: "stretch", justifyContent: "flex-start", overflow: "hidden", minWidth: 0, flexShrink: 0, borderRadius: "10px", bgcolor: "common.white", color: "text.primary", textAlign: "left", pointerEvents: "auto",
          boxShadow: "0 4px 10px rgba(0,0,0,.4)", opacity: usable || card === "PARDON" ? 1 : 0.7, "&:hover, &.Mui-focusVisible": { bgcolor: "grey.100" }, "&.Mui-focusVisible": { outline: `3px solid ${GOLD}` },
        }}
      >
        <Box component="span" aria-hidden sx={{ bgcolor: color, display: "grid", placeItems: "center", flexShrink: 0, width: small ? 32 : 44, typography: small ? "body1" : "h3" }}>{icon}</Box>
        <Box component="span" title={text} sx={{ px: 1, py: 0.75, minWidth: 0, alignSelf: "center" }}>
          <Typography variant="subtitle2" component="span" sx={{ display: "block", fontWeight: "bold", lineHeight: 1.25 }}>{name}</Typography>
          {!small && <Typography variant="caption" component="span" sx={{ display: "block", lineHeight: 1.25 }}>{short}</Typography>}
        </Box>
      </ButtonBase>
    );
  });
}

/** The big round button: throws the dice, then shows what they came to. */
function RollButton({ me, held, act, size, ...clock }: TableProps & { me: Seat; size: number }) {
  const { table } = clock;
  const ready = table.phase === "ROLL" && !me.rolled && !me.detained && !held;
  const throwing = table.phase === "ROLL" || table.phase === "ROLLED";
  const label = ready ? "ĐỔ" : me.detained ? "Đang bị giữ" : me.rolled ? `Đi ${me.steps} ô` : "Chờ vòng mới";
  return (
    <Box sx={{ borderRadius: "50%", boxShadow: "0 12px 28px rgba(0,0,0,.5)", pointerEvents: "auto", opacity: ready || me.rolled ? 1 : 0.65 }}>
      <TimeRing {...clock} deadline={throwing ? table.deadline : 0} total={PHASE_MS.ROLL} size={size}>
        <ButtonBase
          disabled={!ready} aria-label={ready ? "Đổ xúc xắc" : label} onClick={() => act({ type: "town.roll", data: {} })}
          sx={{ width: "100%", height: "100%", borderRadius: "50%", border: "4px solid white", display: "flex", flexDirection: "column", gap: 0.5, color: "common.white", background: "radial-gradient(circle at 35% 28%, rgba(108,192,255,1), rgba(10,123,239,1) 55%, rgba(0,79,179,1))", boxShadow: "inset 0 -8px 14px rgba(0,0,0,.25), inset 0 6px 10px rgba(255,255,255,.35)", "&:active": { transform: "translateY(2px)" }, "&.Mui-focusVisible": { outline: `4px solid ${GOLD}` } }}
        >
          {me.rolled
            ? <Box component="span" sx={{ display: "flex", gap: 0.75 }}><Die value={me.dice[0]} size={size * 0.24} turn={-9} /><Die value={me.dice[1]} size={size * 0.24} turn={9} /></Box>
            : <CasinoIcon sx={{ width: size * 0.3, height: size * 0.3 }} />}
          <Typography variant={ready ? "h4" : "caption"} component="span" sx={{ fontWeight: "bold", lineHeight: 1.1, textShadow: "0 2px 0 rgba(0,0,0,.3)" }}>{label}</Typography>
        </ButtonBase>
      </TimeRing>
    </Box>
  );
}

/** After the throw: go, or spend energy on another throw or a few squares more or less. */
function ThrowChoice({ table, me, held, act, columns }: TableProps & { me: Seat; columns: number }) {
  const total = me.dice[0] + me.dice[1];
  const small = { ...glassButtonSx, minWidth: 0, px: 0 } as const;
  return (
    <Box role="group" aria-label="Chọn cách đi" sx={{ ...panelSx, p: 1.25, width: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 1, pointerEvents: "auto" }}>
      <Box sx={{ display: "flex", gap: 1 }}>
        <ErgButton autoFocus disabled={held} onClick={() => act({ type: "town.go", data: { nudge: 0 } })} sx={{ flex: 1.3, minWidth: 0, px: 1, whiteSpace: "nowrap" }}>Đi {total} ô</ErgButton>
        <ErgButton variant="outlined" disabled={held || table.rerolled || me.energy < 1} onClick={() => act({ type: "town.reroll", data: {} })} sx={{ ...glassButtonSx, flex: 1, minWidth: 0, px: 1, whiteSpace: "nowrap" }}>Đổ lại ⚡</ErgButton>
      </Box>
      <Box role="group" aria-label="Nhích thêm hoặc lùi, tốn 1 năng lượng" sx={{ display: "grid", gridTemplateColumns: `repeat(${columns}, 1fr)`, gap: 0.5 }}>
        <Typography variant="caption" component="span" sx={{ gridColumn: "1 / -1", lineHeight: 1.2 }}>Nhích thêm hoặc lùi ⚡</Typography>
        {[-3, -2, -1, 1, 2, 3].map((nudge) => <ErgButton key={nudge} size="small" variant="outlined" disabled={held || me.energy < 1 || total + nudge < 1} aria-label={`Đi ${total + nudge} ô`} onClick={() => act({ type: "town.go", data: { nudge } })} sx={small}>{nudge > 0 ? `+${nudge}` : nudge}</ErgButton>)}
      </Box>
    </Box>
  );
}

function SoundButton() {
  const [on, setOn] = useState(soundOn);
  const toggle = () => {
    setSoundOn(!on);
    setOn(!on);
    wakeSound();
  };
  return <ButtonBase aria-label={on ? "Tắt âm thanh" : "Bật âm thanh"} aria-pressed={on} onClick={toggle} sx={{ ...panelSx, borderRadius: "50%", width: 34, height: 34, pointerEvents: "auto" }}>{on ? <VolumeUpIcon fontSize="small" /> : <VolumeOffIcon fontSize="small" />}</ButtonBase>;
}

type TownHudProps = TableProps & { layout: TownLayout; /** The last thing that happened. */ note: string | null; /** Who has just met on one square. */ meeting: string | null; clock: ReactNode; rank: string; onPlay: (card: HandCard) => void; onTrade: () => void };

export function TownHud({ layout, note, meeting, clock, rank, onPlay, onTrade, ...props }: TownHudProps) {
  const { table, meId, held, act } = props;
  const seat = table.seats.findIndex(({ id }) => id === meId);
  const me = table.seats[seat];
  const small = layout.kind !== "wide";
  if (!me) return null;
  const opponents = table.seats.map((each, index) => (index === seat ? null : <Opponent key={each.id} table={table} seat={each} index={index} small={small} />));
  const before = table.phase === "ROLL" || table.phase === "ROLLED";
  const choosing = before && me.rolled && !me.set;
  const canPlay = table.phase === "ROLL" && !me.rolled && !me.detained && !table.played && !held;
  const canShield = before && !held && !me.shield && !me.detained && me.energy >= SHIELD_COST;
  const canTrade = table.phase !== "WALK" && table.phase !== "QUESTION" && !held && !table.offered && me.debt === 0 && Object.keys(table.plots).length > 0;
  const sideButton = { ...glassButtonSx, bgcolor: "rgba(12,24,48,.8)", pointerEvents: "auto", whiteSpace: "nowrap", flex: 1, minWidth: 0, px: 1 } as const;
  const extras = (
    <Box sx={{ display: "flex", flexDirection: layout.kind === "tall" ? "column" : "row", gap: 0.75, width: layout.kind === "tall" ? "auto" : "100%" }}>
      <ErgButton size="small" variant="outlined" leadingIcon={<SwapHorizIcon />} disabled={!canTrade} onClick={onTrade} sx={sideButton}>Đổi đất</ErgButton>
      {canShield && <ErgButton size="small" variant="outlined" leadingIcon={<ShieldIcon />} title="Chặn lần trả tiền thuê tới" onClick={() => act({ type: "town.shield", data: {} })} sx={sideButton}>Khiên {SHIELD_COST}⚡</ErgButton>}
    </Box>
  );
  const met = meeting && <Typography role="status" variant="subtitle2" component="p" sx={{ px: 1.25, py: 0.75, borderRadius: "12px", bgcolor: GOLD, color: NIGHT, fontWeight: "bold", lineHeight: 1.3 }}>{meeting}</Typography>;
  const strip = [
    <Box key="clock" sx={{ ...panelSx, ...pillSx, display: "flex", gap: 0.75 }}>{clock}</Box>,
    rank && !small && <Box key="rank" sx={{ ...panelSx, ...pillSx }}>Hạng {rank}</Box>,
    table.bell && <Box key="bell" role="status" title={BELLS[table.bell.kind].hint} sx={{ ...pillSx, bgcolor: GOLD, color: NIGHT }}>{BELLS[table.bell.kind].name} · <Seconds {...props} deadline={table.bell.until} />s</Box>,
    table.rush && <Box key="rush" role="status" sx={{ ...pillSx, bgcolor: "error.main", color: "common.white" }}>Tiền thuê ×2</Box>,
  ];

  if (small) {
    const upright = layout.kind === "tall";
    return (
      <>
        <Box sx={{ position: "absolute", left: 8, top: 8, ...(upright ? { right: GAME_EXIT_ROOM } : { width: layout.insets.left - 16 }), display: "flex", flexDirection: "column", gap: 0.75, pointerEvents: "none" }}>
          <MyCard table={table} me={me} seat={seat} small />
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, alignItems: "center" }}>{strip}<SoundButton /></Box>
          <Box sx={{ display: "flex", justifyContent: "space-around" }}>{opponents}</Box>
        </Box>
        <Box sx={{ position: "absolute", right: 8, bottom: 8, ...(upright ? { left: 8 } : { width: layout.insets.right - 16 }), display: "flex", flexDirection: "column", alignItems: "center", gap: 0.75, pointerEvents: "none" }}>
          {met}
          {note && upright && !met && <Typography role="log" variant="caption" component="p" noWrap sx={{ maxWidth: "100%", color: "common.white" }}>{note}</Typography>}
          {choosing && <ThrowChoice {...props} me={me} columns={upright ? 6 : 3} />}
          {!choosing && <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 0.75, pointerEvents: "auto" }}><Hand table={table} ready={canPlay} small onPlay={onPlay} /></Box>}
          <Box sx={{ width: "100%", display: "flex", flexDirection: upright ? "row" : "column", alignItems: "center", justifyContent: "space-between", gap: 0.75 }}><RoundBar {...props} small />{(upright || !choosing) && <><RollButton {...props} me={me} size={84} />{(upright || !met) && extras}</>}</Box>
        </Box>
      </>
    );
  }
  return (
    <Box sx={{ position: "absolute", left: 12, top: 10, width: COLUMN, height: `calc((100% - 18px) / ${layout.scale})`, transform: `scale(${layout.scale})`, transformOrigin: "0 0", display: "flex", flexDirection: "column", gap: 0.75 }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0.5 }}>{strip}<SoundButton /></Box>
      <MyCard table={table} me={me} seat={seat} small={false} />
      {opponents}
      <RoundBar {...props} small={false} />
      <Box sx={{ flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column", gap: 0.75, justifyContent: "center" }}>
        {choosing ? <ThrowChoice {...props} me={me} columns={6} /> : (
          <>
            {note && !met && <Typography role="log" aria-label="Vừa xảy ra" variant="caption" component="p" sx={{ color: "common.white", lineHeight: 1.3 }}>{note}</Typography>}
            <Hand table={table} ready={canPlay} small={Boolean(met)} onPlay={onPlay} />
            {met}
          </>
        )}
      </Box>
      {!choosing && !met && extras}
      <Box sx={{ display: "grid", placeItems: "center" }}><RollButton {...props} me={me} size={104} /></Box>
    </Box>
  );
}
