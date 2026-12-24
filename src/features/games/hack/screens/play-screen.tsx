import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { useEffect, useRef, useState, type ReactNode } from "react";

import type { HackGuessData, HackResultData, HackTargetChoice, LeaderboardData, LootResultData, LootSlotData, PlayerState } from "@/features/games/game-types";
import { HACK_GAME_DISPLAY_NAME, hk } from "@/features/games/hack/hack-tokens";
import { startHackStage, type HackStage, type StageTone } from "@/features/games/hack/stage/hack-stage";
import { HackScreen, formatClock, formatNumber } from "@/features/games/hack/ui/hack-ui";
import { GAME_EXIT_HEIGHT, GAME_EXIT_ROOM } from "@/features/games/ui/game-exit";
import { useNow } from "@/features/games/use-now";

const c = hk.color;

/** Share of the victim's coins a right guess takes; the server decides, this is only for the hint. */
const STEAL_PERCENT = 25;
/** How long a result stays before the next question comes by itself. */
const BOX_RESULT_MS = 2200;
const HACK_RESULT_MS = 4500;
const COUNT_MS = 900;

export type PlayStep = "QUESTION" | "LOOT" | "LOOT_RESULT" | "HACK_TARGET" | "HACK_GUESS";

/** What a machine held, in the words the student reads. */
export function lootText(slot: LootSlotData): string {
  if (slot.kind === "EMPTY") return "TRỐNG";
  if (slot.kind === "HACK_COMMAND") return "LỆNH HACK";
  if (slot.kind === "DOUBLE") return "x2";
  if (slot.kind === "TRIPLE") return "x3";
  return `+${formatNumber(slot.coins)}`;
}

function lootTone(slot: LootSlotData): StageTone {
  return slot.kind === "EMPTY" ? "none" : slot.kind === "HACK_COMMAND" ? "hack" : "gain";
}

/** The number on screen runs to its new value instead of jumping. */
function useCountUp(value: number) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const begin = from.current;
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / COUNT_MS);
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

/** Top bar: coins, rank, own password, shared clock; its right end and its height leave room for the exit button. */
function GameBar({ phone, me, getRemainingMs }: { phone: boolean; me: PlayerState; getRemainingMs: (nowMs: number) => number }) {
  const remaining = getRemainingMs(useNow(1000));
  const coins = useCountUp(me.coins);
  return (
    <Box sx={{ position: "relative", display: "flex", alignItems: "center", flexWrap: "wrap", gap: phone ? "10px" : "22px", padding: phone ? "8px 12px" : "10px 24px", paddingRight: GAME_EXIT_ROOM, minHeight: `${GAME_EXIT_HEIGHT}px`, boxSizing: "border-box", bgcolor: c.panel, borderBottom: `1px solid ${c.border}`, fontSize: phone ? hk.fs[13] : hk.fs[16] }}>
      {phone ? null : <Box component="span" sx={{ color: c.green, fontWeight: hk.font.weightBold }}>{HACK_GAME_DISPLAY_NAME.toUpperCase()}</Box>}
      <span>Xu <Box component="span" aria-live="polite" sx={{ color: c.yellow, fontWeight: hk.font.weightBold, fontSize: phone ? hk.fs[16] : hk.fs[22] }}>{formatNumber(coins)}</Box></span>
      <span>Hạng <Box component="span" sx={{ color: c.white, fontWeight: hk.font.weightBold }}>{me.rank}/{me.playerCount}</Box></span>
      {me.password ? <span>Mật khẩu <Box component="span" sx={{ color: c.cyan, fontWeight: hk.font.weightBold }}>{me.password}</Box></span> : null}
      <Box component="span" sx={{ marginLeft: "auto", color: c.yellow, fontWeight: hk.font.weightBold }}>{formatClock(remaining)}</Box>
    </Box>
  );
}

/** One choice under the network; the same choice can be made on the picture or with the number keys. */
function Choice({ phone, tone, disabled, onClick, children, hint }: { phone: boolean; tone: string; disabled: boolean; onClick: () => void; children: ReactNode; hint: string }) {
  return (
    <ButtonBase type="button" disabled={disabled} onClick={onClick} sx={{ flex: 1, minHeight: phone ? "56px" : "72px", flexDirection: "column", gap: "2px", border: `2px solid ${tone}`, borderRadius: `${hk.radius.panel}px`, bgcolor: c.panel, color: tone, fontFamily: "inherit", fontSize: phone ? hk.fs[17] : hk.fs[22], fontWeight: hk.font.weightBold, "&:hover:not(.Mui-disabled), &.Mui-focusVisible": { bgcolor: c.selected }, "&.Mui-focusVisible": { outline: `2px solid ${c.white}`, outlineOffset: "2px" }, "&.Mui-disabled": { opacity: 0.45 } }}>
      {children}
      <Box component="span" sx={{ fontSize: hk.fs[12], color: c.dim, fontWeight: hk.font.weightMedium }}>{hint}</Box>
    </ButtonBase>
  );
}

/** Rows the board shows; a student below them still sees their own line. */
const BOARD_ROWS = 5;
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
      <Box sx={{ color: c.dim, fontWeight: hk.font.weightBold, fontSize: hk.fs[12] }}>BẢNG XẾP HẠNG</Box>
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
  step: PlayStep;
  getRemainingMs: (nowMs: number) => number;
  locked: boolean;
  loot: LootResultData | null;
  targets: HackTargetChoice[] | null;
  guess: HackGuessData | null;
  hack: HackResultData | null;
  hacked: { by: string; amount: number; seq: number } | null;
  board: LeaderboardData | null;
  onPick: (slot: number) => void;
  onAim: (playerId: string) => void;
  onGuess: (option: number) => void;
  onNext: () => void;
  /** The question card, over the network. */
  children?: ReactNode;
};

/** Everything between two questions happens here, on one network picture that stays up for the whole game. */
export function PlayScreen({ phone, me, step, getRemainingMs, locked, loot, targets, guess, hack, hacked, board, onPick, onAim, onGuess, onNext, children }: PlayScreenProps) {
  const host = useRef<HTMLDivElement | null>(null);
  const stage = useRef<HackStage | null>(null);
  const pickRef = useRef<(slot: number) => void>(() => undefined);
  const [sent, setSent] = useState(false);

  const canPick = step === "LOOT" && !locked && !sent;
  const canAim = step === "HACK_TARGET" && !locked && !sent;
  const canGuess = step === "HACK_GUESS" && !locked && !sent;
  const aim = (index: number) => {
    const target = targets?.[index];
    if (!canAim || !target) return;
    setSent(true);
    onAim(target.playerId);
  };
  const pick = (slot: number) => {
    if (!canPick) return;
    setSent(true);
    stage.current?.breach(slot);
    onPick(slot);
  };
  const tryGuess = (option: number) => {
    if (!canGuess) return;
    setSent(true);
    onGuess(option);
  };
  useEffect(() => { pickRef.current = pick; });

  useEffect(() => {
    if (!host.current) return undefined;
    const started = startHackStage(host.current, { onPick: (slot) => pickRef.current(slot) });
    stage.current = started;
    return () => {
      started.destroy();
      stage.current = null;
    };
  }, []);

  // A new step opens the choices again.
  const [seenStep, setSeenStep] = useState(step);
  if (seenStep !== step) {
    setSeenStep(step);
    setSent(false);
  }

  useEffect(() => {
    const s = stage.current;
    if (!s) return;
    if (step === "QUESTION") s.idle();
    else if (step === "LOOT") s.pick();
    else if (step === "HACK_TARGET" && loot) s.reveal(loot.pickedSlot, lootText(loot.slots[loot.pickedSlot]), "hack");
    else if (step === "HACK_GUESS" && guess) s.guess(guess.targetName);
    else if (step === "LOOT_RESULT" && hack) s.hackResult(hack.correct, hack.correct ? `LẤY ĐƯỢC +${formatNumber(hack.amount)} XU` : "SAI MẬT KHẨU");
    else if (step === "LOOT_RESULT" && loot) s.reveal(loot.pickedSlot, lootText(loot.slots[loot.pickedSlot]), lootTone(loot.slots[loot.pickedSlot]));
  }, [step, loot, guess, hack]);

  useEffect(() => {
    if (hacked) stage.current?.alarm(`${hacked.by} vừa hack bạn: -${formatNumber(hacked.amount)} xu`);
  }, [hacked]);

  useEffect(() => {
    if (step !== "LOOT_RESULT" || locked) return undefined;
    const id = setTimeout(onNext, hack ? HACK_RESULT_MS : BOX_RESULT_MS);
    return () => clearTimeout(id);
  }, [step, locked, onNext, hack]);

  useEffect(() => {
    if (step !== "LOOT" && step !== "HACK_TARGET" && step !== "HACK_GUESS") return undefined;
    const handler = (event: KeyboardEvent) => {
      const index = ["1", "2", "3", "4", "5"].indexOf(event.key);
      if (index < 0 || event.ctrlKey || event.metaKey || event.altKey) return;
      if (step === "LOOT") pickRef.current(index);
      else if (step === "HACK_TARGET") aim(index);
      else tryGuess(index);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  const prize = guess ? Math.floor((guess.coins * STEAL_PERCENT) / 100) : 0;
  const line =
    step === "LOOT" ? "Đúng rồi! Chọn 1 trong 3 máy: bên trong có thể là xu, x2, x3, lệnh hack hoặc trống."
    : step === "HACK_TARGET" ? `LỆNH HACK! Chọn người để hack, đúng mật khẩu thì lấy ${STEAL_PERCENT}% xu của họ.`
    : step === "HACK_GUESS" && guess ? `Mật khẩu của ${guess.targetName} là gì? Đoán 1 lần, đúng thì lấy ${formatNumber(prize)} xu.`
    : step === "LOOT_RESULT" && hack ? (hack.correct ? `Bạn lấy ${STEAL_PERCENT}% xu của ${hack.targetName}.` : `${hack.targetName} giữ nguyên xu.`)
    : step === "LOOT_RESULT" ? `Bạn đang có ${formatNumber(me.coins)} xu.`
    : "";

  return (
    <HackScreen phone={phone} label={HACK_GAME_DISPLAY_NAME}>
      <GameBar phone={phone} me={me} getRemainingMs={getRemainingMs} />
      <Box sx={{ position: "relative", flex: 1, minHeight: 0, display: phone || !board ? "flex" : "grid", flexDirection: "column", gridTemplateColumns: "minmax(0, 1fr) 260px" }}>
        <Box sx={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
          <Box sx={{ position: "relative", width: "100%", aspectRatio: "16 / 9", maxHeight: phone ? "46vh" : "calc(100vh - 220px)", alignSelf: "center" }}>
            <Box ref={host} sx={{ position: "absolute", inset: 0 }} />
          </Box>
          <Box sx={{ padding: phone ? "10px 12px 14px" : "12px 24px 18px", display: "flex", flexDirection: "column", gap: "10px" }}>
            <Box role="status" sx={{ minHeight: "1.5em", textAlign: "center", fontSize: phone ? hk.fs[14] : hk.fs[18], color: c.mint }}>{line}</Box>
            {step === "LOOT" ? (
              <Box role="group" aria-label="Ba máy" sx={{ display: "flex", gap: "10px" }}>
                {[0, 1, 2].map((slot) => <Choice key={slot} phone={phone} tone={c.green} disabled={!canPick} onClick={() => pick(slot)} hint={phone ? "" : `phím ${slot + 1}`}>Máy {slot + 1}</Choice>)}
              </Box>
            ) : null}
            {step === "HACK_TARGET" && targets ? (
              <Box role="group" aria-label="Chọn người để hack" sx={{ display: "flex", gap: "10px", flexDirection: phone ? "column" : "row" }}>
                {targets.map((target, index) => (
                  <Choice key={target.playerId} phone={phone} tone={c.red} disabled={!canAim} onClick={() => aim(index)} hint={phone ? `${formatNumber(target.coins)} xu` : `${formatNumber(target.coins)} xu · phím ${index + 1}`}>
                    {target.displayName}
                  </Choice>
                ))}
              </Box>
            ) : null}
            {step === "HACK_GUESS" && guess ? (
              <Box role="group" aria-label="Các mật khẩu" sx={{ display: "flex", gap: "10px", flexDirection: phone ? "column" : "row" }}>
                {guess.options.map((word, option) => <Choice key={word} phone={phone} tone={c.cyan} disabled={!canGuess} onClick={() => tryGuess(option)} hint={phone ? "" : `phím ${option + 1}`}>{word}</Choice>)}
              </Box>
            ) : null}
          </Box>
          {phone && board ? <Board board={board} me={me} phone /> : null}
        </Box>
        {phone || !board ? null : <Board board={board} me={me} phone={false} />}
      </Box>
      {children}
    </HackScreen>
  );
}
