import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { keyframes } from "@mui/material/styles";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";

import type { HackEvent, HackView, LeaderboardData, PlayerState } from "@/features/games/game-types";
import { HACK_GAME_DISPLAY_NAME, hk } from "@/features/games/hack/hack-tokens";
import { beep, setSoundOn, soundOn } from "@/features/games/hack/ui/hack-sound";
import { HackAlarm, HackTerminal, LAYER_NAMES } from "@/features/games/hack/ui/hack-terminal";
import { HackScreen, Panel, formatClock, formatNumber } from "@/features/games/hack/ui/hack-ui";
import { GAME_EXIT_HEIGHT, GAME_EXIT_ROOM } from "@/features/games/ui/game-exit";
import { useNow } from "@/features/games/use-now";
import { prefersReducedMotion } from "@/lib/platform";

const c = hk.color;
const COUNT_MS = 900;
/** How long the terminal stays in view after a layer falls, before the next question covers it. */
const HOLD_MS = 1100;
/** The last stretch of the match, when the server doubles every gain. */
export const RUSH_MS = 60_000;
const HELD: HackEvent["kind"][] = ["LAYER", "VAULT", "SENT", "SKIPPED"];
const SOUNDS: Partial<Record<HackEvent["kind"], Parameters<typeof beep>[0]>> = { TYPO: "bad", LAYER: "ok", VAULT: "loot", STOLE: "loot", BLOCKED: "ok", FAILED: "bad", ROBBED: "bad", ALERT: "alarm" };

const pulse = keyframes`50% { opacity: .35; }`;
const travel = keyframes`from { background-position: 0 0; } to { background-position: 24px 0; }`;
const still = { "@media (prefers-reduced-motion: reduce)": { animation: "none" } } as const;

export type PlayStep = "QUESTION" | "TERMINAL";

/** The number on screen runs to its new value instead of jumping. */
function useCountUp(value: number) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const begin = from.current;
    let frame = 0;
    const step = (now: number) => {
      const t = prefersReducedMotion() ? 1 : Math.min(1, (now - start) / COUNT_MS);
      const next = Math.round(begin + (value - begin) * t);
      from.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

/** Top bar: own machine, data, rank, the shared clock; its right end and its height leave room for the exit button. */
function GameBar({ phone, me, hack, getRemainingMs }: { phone: boolean; me: PlayerState; hack: HackView; getRemainingMs: (nowMs: number) => number }) {
  const remaining = getRemainingMs(useNow(1000));
  const data = useCountUp(me.coins);
  const [sound, setSound] = useState(soundOn);
  const rush = remaining > 0 && remaining <= RUSH_MS;
  return (
    <Box sx={{ position: "relative", display: "flex", alignItems: "center", flexWrap: "wrap", gap: phone ? "10px" : "22px", padding: phone ? "8px 12px" : "10px 24px", paddingRight: GAME_EXIT_ROOM, minHeight: `${GAME_EXIT_HEIGHT}px`, boxSizing: "border-box", bgcolor: c.panel, borderBottom: `1px solid ${c.border}`, fontSize: phone ? hk.fs[13] : hk.fs[16] }}>
      {phone ? null : <Box component="span" sx={{ color: c.green, fontWeight: hk.font.weightBold }}>{HACK_GAME_DISPLAY_NAME.toUpperCase()}</Box>}
      <span>Máy <Box component="span" sx={{ color: c.cyan, fontWeight: hk.font.weightBold }}>{hack.code}</Box></span>
      <span>Dữ liệu <Box component="span" aria-live="polite" sx={{ color: c.yellow, fontWeight: hk.font.weightBold, fontSize: phone ? hk.fs[16] : hk.fs[22] }}>{formatNumber(data)} MB</Box></span>
      <span>Hạng <Box component="span" sx={{ color: c.white, fontWeight: hk.font.weightBold }}>{me.rank}/{me.playerCount}</Box></span>
      {rush ? <Box component="span" role="status" sx={{ color: c.bg, bgcolor: c.yellow, fontWeight: hk.font.weightBold, padding: "2px 10px", borderRadius: `${hk.radius.chip}px` }}>PHÚT CHÓT · MỌI THỨ x2</Box> : null}
      <ButtonBase type="button" aria-pressed={sound} onClick={() => { setSoundOn(!sound); setSound(!sound); }} sx={{ marginLeft: "auto", minHeight: "36px", padding: "0 10px", border: `1px solid ${c.border}`, borderRadius: `${hk.radius.chip}px`, color: sound ? c.text : c.dim, fontFamily: "inherit", fontSize: hk.fs[13], fontWeight: hk.font.weightBold, "&.Mui-focusVisible": { outline: `2px solid ${c.white}`, outlineOffset: "2px" } }}>
        {sound ? "ÂM: BẬT" : "ÂM: TẮT"}
      </ButtonBase>
      <Box component="span" sx={{ color: c.yellow, fontWeight: hk.font.weightBold }}>{formatClock(remaining)}</Box>
    </Box>
  );
}

/** The server under attack: the student's machine on the left, then its layers, the broken ones lit. */
function ServerPath({ hack, last }: { hack: HackView; last: HackEvent | undefined }) {
  const number = String(hack.servers + 1).padStart(2, "0");
  const node = (label: string, sub: string, color: string, live: boolean) => (
    <Box sx={{ flex: "0 1 190px", minWidth: 0, border: `2px solid ${color}`, borderRadius: `${hk.radius.panel}px`, bgcolor: c.panel, padding: "12px 10px", textAlign: "center", animation: live ? `${pulse} 1.2s ease-in-out infinite` : "none", ...still }}>
      <Box sx={{ color, fontSize: hk.fs[16], fontWeight: hk.font.weightBold, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</Box>
      <Box sx={{ color: c.dim, fontSize: hk.fs[12] }}>{sub}</Box>
    </Box>
  );
  return (
    <Panel component="section" sx={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: "12px" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", gap: "12px", color: c.dim, fontSize: hk.fs[13], fontWeight: hk.font.weightBold }}>
        <span>MỤC TIÊU · <Box component="span" sx={{ color: c.white }}>may-chu-{number}.gia-lap</Box></span>
        <span>đã phá {hack.servers} máy chủ</span>
      </Box>
      <Box role="list" aria-label="Các lớp phòng thủ" sx={{ display: "flex", alignItems: "center" }}>
        {node(hack.code, "máy của bạn", c.cyan, false)}
        {hack.layers.map((layer, index) => {
          const done = index < hack.layer;
          const here = index === hack.layer;
          const open = here && hack.command !== null;
          const color = done ? c.green : here ? c.yellow : c.strike;
          return (
            <Fragment key={layer}>
              <Box aria-hidden sx={{ flex: 1, minWidth: "16px", height: "4px", backgroundImage: `linear-gradient(90deg, ${done || open ? c.green : c.strike} 50%, transparent 50%)`, backgroundSize: "12px 4px", animation: open ? `${travel} .6s linear infinite` : "none", ...still }} />
              <Box role="listitem" sx={{ display: "contents" }}>{node(`${index + 1} · ${LAYER_NAMES[layer]}`, done ? "đã phá" : open ? "lộ lỗ hổng: gõ lệnh" : here ? "đang dò" : "còn khoá", color, open)}</Box>
            </Fragment>
          );
        })}
      </Box>
      {last?.kind === "VAULT" ? <Box role="status" sx={{ textAlign: "center", color: c.yellow, fontSize: hk.fs[20], fontWeight: hk.font.weightBold }}>ĐÃ LẤY DỮ LIỆU +{formatNumber(last.gain ?? 0)} MB · sang máy chủ kế</Box> : null}
    </Panel>
  );
}

/** Rows the board shows; a student below them still sees their own line. */
const BOARD_ROWS = 6;
const BOARD_ROWS_PHONE = 3;

function BoardRow({ rank, name, total, mine }: { rank: number; name: string; total: number; mine: boolean }) {
  return (
    <Box sx={{ display: "flex", gap: "8px", color: mine ? c.yellow : c.text, fontWeight: mine ? hk.font.weightBold : hk.font.weightMedium }}>
      <Box component="span" sx={{ width: "26px", color: c.dim }}>{rank}</Box>
      <Box component="span" sx={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</Box>
      <span>{formatNumber(total)}</span>
    </Box>
  );
}

/** Group totals first when the class plays in groups, then the top players and the student's own line. */
function Board({ board, me, phone }: { board: LeaderboardData; me: PlayerState; phone: boolean }) {
  const top = board.top.slice(0, phone ? BOARD_ROWS_PHONE : BOARD_ROWS);
  const own = board.me && !top.some((row) => row.playerId === me.playerId) ? board.me : null;
  return (
    <Box component="aside" aria-label="Bảng xếp hạng" sx={phone ? { borderTop: `1px solid ${c.border}`, bgcolor: c.panel, padding: "10px 12px", fontSize: hk.fs[13], display: "flex", flexDirection: "column", gap: "6px" } : { borderLeft: `1px solid ${c.border}`, bgcolor: c.panel, padding: "14px", fontSize: hk.fs[14], display: "flex", flexDirection: "column", gap: "8px", overflow: "hidden" }}>
      {board.teams?.length ? (
        <>
          <Box sx={{ color: c.dim, fontWeight: hk.font.weightBold, fontSize: hk.fs[12] }}>ĐỘI</Box>
          {board.teams.map((team, index) => <BoardRow key={team.no} rank={index + 1} name={`Đội ${team.no}`} total={team.total} mine={team.no === me.team} />)}
        </>
      ) : null}
      <Box sx={{ color: c.dim, fontWeight: hk.font.weightBold, fontSize: hk.fs[12] }}>BẢNG XẾP HẠNG · MB</Box>
      {top.map((row) => <BoardRow key={row.playerId} rank={row.rank} name={row.displayName} total={row.total} mine={row.playerId === me.playerId} />)}
      {own ? (
        <>
          <Box aria-hidden sx={{ color: c.dim, lineHeight: 1 }}>…</Box>
          <BoardRow rank={own.rank} name={`${me.displayName} (bạn)`} total={own.total} mine />
        </>
      ) : null}
    </Box>
  );
}

type PlayScreenProps = {
  phone: boolean;
  me: PlayerState;
  hack: HackView;
  step: PlayStep;
  getRemainingMs: (nowMs: number) => number;
  clockOffsetMs: number;
  /** Nothing can be sent: offline or paused. */
  locked: boolean;
  events: (HackEvent & { seq: number })[];
  board: LeaderboardData | null;
  onType: (text: string) => void;
  /** The question card, over the terminal. */
  children?: ReactNode;
};

/** The whole match on one screen: the server under attack, the terminal, the board; questions come over it. */
export function PlayScreen({ phone, me, hack, step, getRemainingMs, clockOffsetMs, locked, events, board, onType, children }: PlayScreenProps) {
  const last = events.at(-1);
  // A layer just fell: the question waits a moment so the student sees what the line did.
  const [released, setReleased] = useState(0);
  const holding = last !== undefined && HELD.includes(last.kind) && released !== last.seq;
  useEffect(() => {
    if (!holding) return undefined;
    const id = setTimeout(() => setReleased(last.seq), prefersReducedMotion() ? 0 : HOLD_MS);
    return () => clearTimeout(id);
  }, [holding, last]);

  const heard = useRef(last?.seq ?? 0);
  useEffect(() => {
    if (!last || last.seq === heard.current) return;
    heard.current = last.seq;
    const sound = SOUNDS[last.kind];
    if (sound) beep(sound);
  }, [last]);

  return (
    <HackScreen phone={phone} label={HACK_GAME_DISPLAY_NAME}>
      <GameBar phone={phone} me={me} hack={hack} getRemainingMs={getRemainingMs} />
      <Box sx={{ position: "relative", flex: 1, minHeight: 0, display: phone || !board ? "flex" : "grid", flexDirection: "column", gridTemplateColumns: "minmax(0, 1fr) 260px" }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: "14px", padding: phone ? "12px" : "18px 24px", minWidth: 0 }}>
          <ServerPath hack={hack} last={last} />
          <HackTerminal hack={hack} events={events} open={step === "TERMINAL" && !locked && !hack.incoming} onType={onType} />
        </Box>
        {board ? <Board board={board} me={me} phone={phone} /> : null}
      </Box>
      {holding ? null : children}
      {hack.incoming ? <HackAlarm key={hack.incoming.endsAt} incoming={hack.incoming} clockOffsetMs={clockOffsetMs} locked={locked} onType={onType} /> : null}
    </HackScreen>
  );
}
