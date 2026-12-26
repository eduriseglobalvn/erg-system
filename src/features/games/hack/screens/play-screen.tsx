import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { keyframes } from "@mui/material/styles";
import { useEffect, useRef, useState, type ReactNode } from "react";

import type { HackGuessData, HackResultData, HackTargetChoice, LeaderboardData, LootResultData, LootSlotData, PlayerState } from "@/features/games/game-types";
import { HACK_GAME_DISPLAY_NAME, hk } from "@/features/games/hack/hack-tokens";
import { HackButton, HackScreen, MONO, Panel, PetAvatar, formatClock, formatNumber, glow, petFor } from "@/features/games/hack/ui/hack-ui";
import { GAME_EXIT_HEIGHT, GAME_EXIT_ROOM } from "@/features/games/ui/game-exit";
import { useNow } from "@/features/games/use-now";

const c = hk.color;

/** Share of the victim's points a right guess takes; the server decides, this is only for the hint. */
const STEAL_PERCENT = 25;
/** How long a result stays before the next question comes by itself. */
const BOX_RESULT_MS = 2200;
const HACK_RESULT_MS = 3500;
/** The "your vault was touched" banner leaves by itself and never stops the answering. */
const BANNER_MS = 3000;
const COUNT_MS = 900;
const LAST_MINUTE_MS = 60_000;
const BOARD_ROWS = 10;
const BOARD_ROWS_PHONE = 3;
const STILL = "@media (prefers-reduced-motion: reduce)";

const pop = keyframes`0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}`;
const drop = keyframes`from{transform:translateY(-110%)}to{transform:translateY(0)}`;
const breathe = keyframes`0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}`;

export type PlayStep = "QUESTION" | "LOOT" | "LOOT_RESULT" | "HACK_TARGET" | "HACK_GUESS";

/** What an opened box held, in the words the student reads. */
export function lootText(slot: LootSlotData): string {
  if (slot.kind === "EMPTY") return "TRỐNG";
  if (slot.kind === "HACK_COMMAND") return "ĐỘT NHẬP";
  if (slot.kind === "DOUBLE") return "x2";
  if (slot.kind === "TRIPLE") return "x3";
  return `+${formatNumber(slot.coins)}`;
}

function lootColor(slot: LootSlotData) {
  return slot.kind === "EMPTY" ? c.dim : slot.kind === "HACK_COMMAND" ? c.red : slot.kind === "DOUBLE" || slot.kind === "TRIPLE" ? c.cyan : c.yellow;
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

/** The shared clock; its own component so the second ticks redraw nothing else. */
function Clock({ getRemainingMs, phone }: { getRemainingMs: (nowMs: number) => number; phone: boolean }) {
  const remaining = getRemainingMs(useNow(1000));
  const late = remaining <= LAST_MINUTE_MS;
  return <Box component="span" role="timer" sx={{ ...MONO, fontSize: phone ? hk.fs[18] : hk.fs[24], fontWeight: hk.font.weightBold, color: late ? c.red : c.yellow, textShadow: late ? glow(c.red, 12) : "none" }}>{formatClock(remaining)}</Box>;
}

/** Bottom bar: the student's PET, what is in their vault, their own password and their rank. */
function VaultBar({ phone, me, myPet }: { phone: boolean; me: PlayerState; myPet: string }) {
  const points = useCountUp(me.coins);
  return (
    <Box component="footer" sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: phone ? "10px" : "20px", padding: phone ? "8px 12px" : "12px 24px", bgcolor: c.panel, borderTop: `1px solid ${c.border}` }}>
      <PetAvatar species={myPet} size={phone ? 40 : 52} ring={c.green} />
      <Box>
        <Box sx={{ color: c.dim, fontSize: hk.fs[12] }}>Két sắt của {me.displayName}</Box>
        <Box aria-live="polite" sx={{ ...MONO, fontSize: phone ? hk.fs[22] : hk.fs[30], fontWeight: hk.font.weightBold, color: c.green, textShadow: glow(c.green, 12), lineHeight: 1.1 }}>{formatNumber(points)}</Box>
      </Box>
      {me.password ? (
        <Box>
          <Box sx={{ color: c.dim, fontSize: hk.fs[12] }}>Mật mã của bạn</Box>
          <Box sx={{ ...MONO, fontSize: phone ? hk.fs[14] : hk.fs[18], fontWeight: hk.font.weightBold, color: c.cyan }}>{me.password}</Box>
        </Box>
      ) : null}
      <Box sx={{ marginLeft: "auto", textAlign: "right" }}>
        <Box sx={{ color: c.dim, fontSize: hk.fs[12] }}>Hạng</Box>
        <Box sx={{ ...MONO, fontSize: phone ? hk.fs[18] : hk.fs[24], fontWeight: hk.font.weightBold, color: c.white }}>{me.rank}<Box component="span" sx={{ color: c.dim, fontSize: hk.fs[14] }}>/{me.playerCount}</Box></Box>
      </Box>
    </Box>
  );
}

/** Who moved up or down since the board last came: playerId -> places gained (negative: lost). */
function useMoves(board: LeaderboardData | null) {
  const [seen, setSeen] = useState<{ board: LeaderboardData | null; moves: Record<string, number> }>({ board, moves: {} });
  if (seen.board === board) return seen.moves;
  const before = new Map((seen.board?.top ?? []).map((row) => [row.playerId, row.rank]));
  const moves: Record<string, number> = {};
  for (const row of board?.top ?? []) {
    const old = before.get(row.playerId);
    if (old !== undefined && old !== row.rank) moves[row.playerId] = old - row.rank;
  }
  setSeen({ board, moves });
  return moves;
}

function BoardRow({ rank, name, species, total, mine, move }: { rank: number; name: string; species: string; total: number; mine: boolean; move?: number }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: "8px", padding: "6px 8px", borderRadius: `${hk.radius.chip}px`, bgcolor: mine ? c.selected : "transparent", border: `1px solid ${mine ? c.green : "transparent"}`, color: mine ? c.white : c.text, fontWeight: mine ? hk.font.weightBold : hk.font.weightMedium }}>
      <Box component="span" sx={{ ...MONO, width: "22px", color: rank <= 3 ? c.yellow : c.dim, fontWeight: hk.font.weightBold }}>{rank}</Box>
      <PetAvatar species={species} size={28} ring={mine ? c.green : c.border} />
      <Box component="span" sx={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</Box>
      {move ? <Box component="span" aria-label={move > 0 ? "lên hạng" : "xuống hạng"} sx={{ color: move > 0 ? c.green : c.red, fontWeight: hk.font.weightBold }}>{move > 0 ? "↑" : "↓"}</Box> : null}
      <Box component="span" sx={{ ...MONO, color: mine ? c.green : c.text }}>{formatNumber(total)}</Box>
    </Box>
  );
}

/** Live board: group totals first when the class plays in groups, then the top players and the student's own line. */
function Board({ board, me, myPet, phone }: { board: LeaderboardData; me: PlayerState; myPet: string; phone: boolean }) {
  const moves = useMoves(board);
  const top = board.top.slice(0, phone ? BOARD_ROWS_PHONE : BOARD_ROWS);
  const own = board.me && !top.some((row) => row.playerId === me.playerId) ? board.me : null;
  return (
    <Box component="aside" aria-label="Bảng xếp hạng" sx={{ display: "flex", flexDirection: "column", gap: "4px", padding: phone ? "10px 12px" : "16px 14px", bgcolor: c.panel, fontSize: hk.fs[14], ...(phone ? { borderTop: `1px solid ${c.border}` } : { borderLeft: `1px solid ${c.border}`, overflowY: "auto" }) }}>
      {board.teams?.length ? (
        <>
          <Box sx={{ color: c.dim, fontWeight: hk.font.weightBold, fontSize: hk.fs[12], letterSpacing: "0.08em" }}>ĐỘI</Box>
          {board.teams.map((team, index) => (
            <Box key={team.no} sx={{ display: "flex", gap: "8px", padding: "4px 8px", color: team.no === me.team ? c.green : c.text, fontWeight: hk.font.weightBold }}>
              <Box component="span" sx={{ ...MONO, width: "22px", color: c.dim }}>{index + 1}</Box>
              <Box component="span" sx={{ flex: 1 }}>Đội {team.no}</Box>
              <Box component="span" sx={MONO}>{formatNumber(team.total)}</Box>
            </Box>
          ))}
        </>
      ) : null}
      <Box sx={{ color: c.dim, fontWeight: hk.font.weightBold, fontSize: hk.fs[12], letterSpacing: "0.08em" }}>BẢNG XẾP HẠNG</Box>
      {top.map((row) => {
        const mine = row.playerId === me.playerId;
        return <BoardRow key={row.playerId} rank={row.rank} name={mine ? `${row.displayName} (bạn)` : row.displayName} species={mine ? myPet : petFor(row.playerId)} total={row.total} mine={mine} move={moves[row.playerId]} />;
      })}
      {own ? (
        <>
          <Box aria-hidden sx={{ color: c.dim, lineHeight: 1, paddingLeft: "8px" }}>…</Box>
          <BoardRow rank={own.rank} name={`${me.displayName} (bạn)`} species={myPet} total={own.total} mine />
        </>
      ) : null}
    </Box>
  );
}

/** One secret box: face down it is a locked chip with a number; opened it shows what it held. */
function SecretBox({ index, phone, slot, picked, disabled, onPick }: { index: number; phone: boolean; slot: LootSlotData | null; picked: boolean; disabled: boolean; onPick: () => void }) {
  const size = phone ? 96 : 168;
  const color = slot ? lootColor(slot) : c.cyan;
  const face = { position: "absolute", inset: 0, display: "grid", placeItems: "center", borderRadius: `${hk.radius.panel}px`, backfaceVisibility: "hidden" } as const;
  return (
    <ButtonBase
      type="button"
      disabled={disabled}
      onClick={onPick}
      aria-label={slot ? `Ô ${index + 1}: ${lootText(slot)}${picked ? " (ô bạn chọn)" : ""}` : `Mở ô ${index + 1}`}
      sx={{ width: size, height: size, borderRadius: `${hk.radius.panel}px`, perspective: "600px", opacity: slot && !picked ? 0.55 : 1, animation: slot ? "none" : `${breathe} 2.4s ease-in-out ${index * 0.2}s infinite`, [STILL]: { animation: "none" }, "&:hover .hk-box": { boxShadow: glow(c.cyan, 26) }, "&.Mui-focusVisible": { outline: `2px solid ${c.white}`, outlineOffset: "4px" } }}
    >
      <Box className="hk-box" sx={{ position: "absolute", inset: 0, borderRadius: `${hk.radius.panel}px`, transformStyle: "preserve-3d", transition: `transform .45s ${picked ? "0s" : ".35s"}, box-shadow .15s`, transform: slot ? "rotateY(180deg)" : "none", boxShadow: slot && picked ? glow(color, 30) : "none", [STILL]: { transition: "none" } }}>
        <Box sx={{ ...face, bgcolor: c.cyanPanel, border: `2px solid ${c.cyan}`, backgroundImage: `linear-gradient(135deg, transparent 46%, ${c.cyan}33 46% 54%, transparent 54%)` }}>
          <Box sx={{ display: "grid", placeItems: "center", gap: "4px" }}>
            <Box aria-hidden sx={{ ...MONO, fontSize: phone ? hk.fs[40] : hk.fs[64], fontWeight: hk.font.weightBold, color: c.cyan, lineHeight: 1 }}>?</Box>
            {phone ? null : <Box sx={{ ...MONO, fontSize: hk.fs[12], color: c.dim }}>phím {index + 1}</Box>}
          </Box>
        </Box>
        <Box sx={{ ...face, transform: "rotateY(180deg)", bgcolor: c.panel, border: `2px solid ${color}` }}>
          {slot ? <Box sx={{ ...MONO, fontSize: phone ? hk.fs[20] : hk.fs[34], fontWeight: hk.font.weightBold, color, textAlign: "center", lineHeight: 1.1 }}>{lootText(slot)}</Box> : null}
        </Box>
      </Box>
    </ButtonBase>
  );
}

/** Red strip over the top bar when somebody touched the student's vault; it leaves by itself and covers neither the question nor the exit. */
function VaultAlarm({ hacked, phone }: { hacked: { by: string; amount: number; seq: number } | null; phone: boolean }) {
  const [gone, setGone] = useState<number | null>(null);
  useEffect(() => {
    if (!hacked) return undefined;
    const id = setTimeout(() => setGone(hacked.seq), BANNER_MS);
    return () => clearTimeout(id);
  }, [hacked]);
  if (!hacked || gone === hacked.seq) return null;
  return (
    <Box key={hacked.seq} role="alert" sx={{ position: "absolute", inset: 0, right: GAME_EXIT_ROOM, zIndex: 5, pointerEvents: "none", display: "grid", placeItems: "center", padding: "0 16px", textAlign: "center", bgcolor: c.errPanel, borderBottom: `2px solid ${c.red}`, color: c.errText, fontWeight: hk.font.weightBold, fontSize: phone ? hk.fs[14] : hk.fs[18], boxShadow: glow(c.red, 30), animation: `${drop} .25s ease-out`, [STILL]: { animation: "none" } }}>
      {hacked.amount > 0 ? `💥 Bạn bị ${hacked.by} đột nhập, mất ${formatNumber(hacked.amount)} điểm!` : `⚠️ ${hacked.by} đang rình két của bạn!`}
    </Box>
  );
}

type PlayScreenProps = {
  phone: boolean;
  me: PlayerState;
  /** The student's own PET, or the one their id gives when they have none. */
  myPet: string;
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
  /** The question card, over the stage. */
  children?: ReactNode;
};

/** Everything between two questions: the three secret boxes, the break-in and its result (plan S3 to S7). */
export function PlayScreen({ phone, me, myPet, step, getRemainingMs, locked, loot, targets, guess, hack, hacked, board, onPick, onAim, onGuess, onNext, children }: PlayScreenProps) {
  const [sent, setSent] = useState(false);
  const [chosen, setChosen] = useState<number | null>(null);

  // A new step opens the choices again.
  const [seenStep, setSeenStep] = useState(step);
  if (seenStep !== step) {
    setSeenStep(step);
    setSent(false);
    setChosen(null);
  }

  const free = !locked && !sent;
  const pick = (slot: number) => {
    if (step !== "LOOT" || !free || slot > 2) return;
    setSent(true);
    setChosen(slot);
    onPick(slot);
  };
  const aim = (index: number) => {
    const target = targets?.[index];
    if (step !== "HACK_TARGET" || !free || !target) return;
    setSent(true);
    onAim(target.playerId);
  };
  const breakIn = () => {
    if (step !== "HACK_GUESS" || !free || chosen === null) return;
    setSent(true);
    onGuess(chosen);
  };

  useEffect(() => {
    if (step !== "LOOT_RESULT" || locked) return undefined;
    const id = setTimeout(onNext, hack ? HACK_RESULT_MS : BOX_RESULT_MS);
    return () => clearTimeout(id);
  }, [step, locked, onNext, hack]);

  useEffect(() => {
    if (step !== "LOOT" && step !== "HACK_TARGET" && step !== "HACK_GUESS") return undefined;
    const handler = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const index = ["1", "2", "3", "4", "5"].indexOf(event.key);
      if (step === "HACK_GUESS" && event.key === "Enter") breakIn();
      else if (index < 0) return;
      else if (step === "LOOT") pick(index);
      else if (step === "HACK_TARGET") aim(index);
      else if (free && guess && index < guess.options.length) setChosen(index);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  const opened = step === "LOOT" ? null : loot;
  const prize = guess ? Math.floor((guess.coins * STEAL_PERCENT) / 100) : 0;
  const boxLine =
    step === "LOOT" ? "Đúng rồi! Chọn 1 ô bí mật."
    : opened ? (opened.slots[opened.pickedSlot].kind === "EMPTY" ? "Ô trống. Câu sau gỡ lại nhé!" : opened.slots[opened.pickedSlot].kind === "HACK_COMMAND" ? "Bạn có 1 lượt đột nhập!" : `Két của bạn: ${formatNumber(me.coins)} điểm`)
    : "";

  const boxes = step === "LOOT" || (step === "LOOT_RESULT" && !hack && opened) ? (
    <Box sx={{ display: "grid", placeItems: "center", gap: phone ? "16px" : "28px" }}>
      <Box role="status" sx={{ fontSize: phone ? hk.fs[18] : hk.fs[28], fontWeight: hk.font.weightBold, color: step === "LOOT" ? c.green : c.white, textAlign: "center" }}>{boxLine}</Box>
      <Box role="group" aria-label="Ba ô bí mật" sx={{ display: "flex", gap: phone ? "12px" : "28px" }}>
        {[0, 1, 2].map((slot) => <SecretBox key={slot} index={slot} phone={phone} slot={opened ? opened.slots[slot] : null} picked={opened ? opened.pickedSlot === slot : chosen === slot} disabled={step !== "LOOT" || !free} onPick={() => pick(slot)} />)}
      </Box>
    </Box>
  ) : null;

  const modalSx = { width: "100%", maxWidth: "640px", padding: phone ? "16px" : "24px 28px", borderRadius: `${hk.radius.modal}px`, borderColor: c.red, boxShadow: glow(c.red, 34), display: "flex", flexDirection: "column", gap: "14px", animation: `${pop} .25s ease-out`, [STILL]: { animation: "none" } } as const;
  const modalTitle = <Box component="h2" sx={{ margin: 0, fontSize: phone ? hk.fs[20] : hk.fs[28], fontWeight: hk.font.weightBold, color: c.red, textAlign: "center" }}>ĐỘT NHẬP KÉT SẮT</Box>;

  const targetModal = step === "HACK_TARGET" && targets ? (
    <Panel component="section" sx={modalSx}>
      {modalTitle}
      <Box sx={{ color: c.dim, textAlign: "center" }}>Chọn một bạn. Đoán đúng mật mã thì trộm {STEAL_PERCENT}% điểm trong két của bạn đó.</Box>
      <Box role="group" aria-label="Chọn két để đột nhập" sx={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        {targets.map((target, index) => (
          <ButtonBase key={target.playerId} type="button" disabled={!free} onClick={() => aim(index)} sx={{ minHeight: "56px", justifyContent: "flex-start", gap: "12px", padding: "6px 14px", textAlign: "left", bgcolor: c.bg, border: `1px solid ${c.border}`, borderRadius: `${hk.radius.chip}px`, color: c.text, fontFamily: "inherit", fontSize: hk.fs[18], fontWeight: hk.font.weightBold, transition: "box-shadow .15s, border-color .15s", "&:hover": { borderColor: c.red, boxShadow: glow(c.red) }, "&.Mui-focusVisible": { outline: `2px solid ${c.white}`, outlineOffset: "2px" } }}>
            {phone ? null : <Box component="span" sx={{ ...MONO, color: c.dim, fontSize: hk.fs[14] }}>{index + 1}</Box>}
            <PetAvatar species={petFor(target.playerId)} size={40} />
            <Box component="span" sx={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{target.displayName}</Box>
            <Box component="span" sx={{ ...MONO, color: c.yellow }}>{formatNumber(target.coins)}</Box>
          </ButtonBase>
        ))}
      </Box>
    </Panel>
  ) : null;

  const guessModal = step === "HACK_GUESS" && guess ? (
    <Panel component="section" sx={modalSx}>
      {modalTitle}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "12px" }}>
        <PetAvatar species={petFor(guess.targetId)} size={phone ? 48 : 64} ring={c.red} />
        <Box>
          <Box sx={{ fontSize: phone ? hk.fs[18] : hk.fs[22], fontWeight: hk.font.weightBold, color: c.white }}>{guess.targetName}</Box>
          <Box sx={{ color: c.dim }}>Két có <Box component="span" sx={{ ...MONO, color: c.yellow, fontWeight: hk.font.weightBold }}>{formatNumber(guess.coins)}</Box> điểm · đoán đúng lấy <Box component="span" sx={{ ...MONO, color: c.green, fontWeight: hk.font.weightBold }}>{formatNumber(prize)}</Box></Box>
        </Box>
      </Box>
      <Box role="group" aria-label="Đoán mật mã" sx={{ display: "grid", gridTemplateColumns: phone ? "1fr" : "repeat(2, minmax(0, 1fr))", gap: "8px" }}>
        {guess.options.map((word, option) => {
          const on = chosen === option;
          return (
            <ButtonBase key={word} type="button" aria-pressed={on} disabled={!free} onClick={() => setChosen(option)} sx={{ ...MONO, minHeight: "56px", gap: "10px", padding: "0 14px", fontSize: hk.fs[18], fontWeight: hk.font.weightBold, color: on ? c.white : c.cyan, bgcolor: on ? c.cyanPanel : c.bg, border: `2px solid ${on ? c.cyan : c.border}`, borderRadius: `${hk.radius.chip}px`, boxShadow: on ? glow(c.cyan) : "none", "&:hover": { borderColor: c.cyan }, "&.Mui-focusVisible": { outline: `2px solid ${c.white}`, outlineOffset: "2px" } }}>
              {phone ? null : <Box component="span" sx={{ color: c.dim, fontSize: hk.fs[14] }}>{option + 1}</Box>}
              {word}
            </ButtonBase>
          );
        })}
      </Box>
      <HackButton tone="red" disabled={!free || chosen === null} onClick={breakIn} fullWidth>ĐỘT NHẬP</HackButton>
      <Box sx={{ color: c.dim, fontSize: hk.fs[13], textAlign: "center" }}>Chỉ được đoán 1 lần.</Box>
    </Panel>
  ) : null;

  const hackOutcome = step === "LOOT_RESULT" && hack ? (
    <Box role="status" sx={{ display: "grid", placeItems: "center", gap: "12px", textAlign: "center", animation: `${pop} .3s ease-out`, [STILL]: { animation: "none" } }}>
      <PetAvatar species={petFor(hack.targetId)} size={phone ? 72 : 104} ring={hack.correct ? c.green : c.red} />
      <Box sx={{ fontSize: phone ? hk.fs[22] : hk.fs[40], fontWeight: hk.font.weightBold, color: hack.correct ? c.green : c.red, textShadow: glow(hack.correct ? c.green : c.red, 20) }}>
        {hack.correct ? `💥 Bạn trộm ${STEAL_PERCENT}% điểm của ${hack.targetName}!` : "❌ Mật mã sai!"}
      </Box>
      <Box sx={{ ...MONO, fontSize: phone ? hk.fs[20] : hk.fs[30], fontWeight: hk.font.weightBold, color: hack.correct ? c.yellow : c.dim }}>{hack.correct ? `+${formatNumber(hack.amount)}` : `${hack.targetName} giữ nguyên két`}</Box>
    </Box>
  ) : null;

  return (
    <HackScreen phone={phone} label={HACK_GAME_DISPLAY_NAME}>
      <Box component="header" sx={{ overflow: "hidden", display: "flex", alignItems: "center", gap: phone ? "10px" : "20px", minHeight: `${GAME_EXIT_HEIGHT}px`, boxSizing: "border-box", padding: phone ? "6px 12px" : "8px 24px", paddingRight: GAME_EXIT_ROOM, bgcolor: c.panel, borderBottom: `1px solid ${c.border}` }}>
        <Box sx={{ ...MONO, fontSize: phone ? hk.fs[14] : hk.fs[18], fontWeight: hk.font.weightBold, color: c.green, textShadow: glow(c.green, 12) }}>{HACK_GAME_DISPLAY_NAME.toUpperCase()}</Box>
        {me.streak > 1 ? <Box sx={{ color: c.yellow, fontWeight: hk.font.weightBold, fontSize: hk.fs[14] }}>Chuỗi đúng <Box component="span" sx={MONO}>x{me.streak}</Box></Box> : null}
        <Box sx={{ marginLeft: "auto" }}><Clock getRemainingMs={getRemainingMs} phone={phone} /></Box>
        <VaultAlarm hacked={hacked} phone={phone} />
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, display: phone || !board ? "flex" : "grid", flexDirection: "column", gridTemplateColumns: "minmax(0, 1fr) 300px" }}>
        <Box sx={{ position: "relative", flex: 1, minHeight: phone ? "52vh" : 0, display: "grid", placeItems: "center", padding: phone ? "14px" : "24px" }}>
          {boxes}
          {targetModal}
          {guessModal}
          {hackOutcome}
          {children}
        </Box>
        {board ? <Board board={board} me={me} myPet={myPet} phone={phone} /> : null}
      </Box>
      <VaultBar phone={phone} me={me} myPet={myPet} />
    </HackScreen>
  );
}
