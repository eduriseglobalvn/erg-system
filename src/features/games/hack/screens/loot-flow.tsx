import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { useEffect, type ReactNode } from "react";

import type { HackGuessData, HackResultData, LootResultData, LootSlotData, PlayerState } from "@/features/games/game-types";
import { HACK_GAME_DISPLAY_NAME, hk } from "@/features/games/hack/hack-tokens";
import { HackButton, HackScreen, formatClock, formatNumber } from "@/features/games/hack/ui/hack-ui";
import { useNow } from "@/features/games/use-now";

const c = hk.color;

/** Share of the victim's coins a right guess takes; the server decides, this is only for the hint. */
const STEAL_PERCENT = 25;
/** How long a result stays before the next question comes by itself. */
const BOX_RESULT_MS = 2000;
const HACK_RESULT_MS = 5000;

type Common = { phone: boolean; me: PlayerState; getRemainingMs: (nowMs: number) => number; locked: boolean };

/** What a box holds, in the words the student reads. */
export function lootText(slot: LootSlotData): string {
  if (slot.kind === "EMPTY") return "Hộp rỗng";
  if (slot.kind === "HACK_COMMAND") return "Lệnh hack";
  if (slot.kind === "DOUBLE") return "Nhân đôi xu";
  if (slot.kind === "TRIPLE") return "Nhân ba xu";
  return `+${formatNumber(slot.coins)} xu`;
}

/** Top bar of every playing screen: coins, rank, own password, shared clock. */
export function GameBar({ phone, me, getRemainingMs }: Omit<Common, "locked">) {
  const remaining = getRemainingMs(useNow(1000));
  return (
    <Box sx={{ position: "relative", display: "flex", alignItems: "center", flexWrap: "wrap", gap: phone ? "10px" : "22px", padding: phone ? "8px 12px" : "10px 24px", bgcolor: c.panel, borderBottom: `1px solid ${c.border}`, fontSize: phone ? hk.fs[13] : hk.fs[16] }}>
      {phone ? null : <Box component="span" sx={{ color: c.green, fontWeight: hk.font.weightBold }}>{HACK_GAME_DISPLAY_NAME.toUpperCase()}</Box>}
      <span>Xu <Box component="span" sx={{ color: c.yellow, fontWeight: hk.font.weightBold }}>{formatNumber(me.coins)}</Box></span>
      <span>Hạng <Box component="span" sx={{ color: c.white, fontWeight: hk.font.weightBold }}>{me.rank}/{me.playerCount}</Box></span>
      {me.password ? <span>Mật khẩu <Box component="span" sx={{ color: c.cyan, fontWeight: hk.font.weightBold }}>{me.password}</Box></span> : null}
      <Box component="span" sx={{ marginLeft: "auto", color: c.yellow, fontWeight: hk.font.weightBold }}>{formatClock(remaining)}</Box>
    </Box>
  );
}

function Frame({ phone, me, getRemainingMs, label, title, hint, children }: Omit<Common, "locked"> & { label: string; title: string; hint: string; children: ReactNode }) {
  return (
    <HackScreen phone={phone} label={label}>
      <GameBar phone={phone} me={me} getRemainingMs={getRemainingMs} />
      <Box sx={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: phone ? "14px" : "20px", padding: phone ? "20px 14px 16px" : "36px 24px 28px" }}>
        <Box sx={{ fontSize: phone ? hk.fs[26] : hk.fs[40], fontWeight: hk.font.weightBold, color: c.green, textAlign: "center", lineHeight: 1.2 }}>{title}</Box>
        <Box sx={{ fontSize: phone ? hk.fs[14] : hk.fs[18], color: c.mint, textAlign: "center" }}>{hint}</Box>
        {children}
      </Box>
    </HackScreen>
  );
}

/** A big tappable card; `tone` is the border and headline colour. */
function Card({ phone, tone = c.border, disabled, onClick, top, main, bottom }: { phone: boolean; tone?: string; disabled?: boolean; onClick?: () => void; top?: ReactNode; main: ReactNode; bottom?: ReactNode }) {
  return (
    <ButtonBase
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      sx={{ flex: phone ? undefined : 1, minHeight: phone ? "84px" : "200px", border: `2px solid ${tone}`, borderRadius: `${hk.radius.panel}px`, bgcolor: c.panel, color: c.text, fontFamily: "inherit", display: "flex", flexDirection: "column", justifyContent: "center", gap: "8px", padding: "12px", "&:hover:not(.Mui-disabled), &.Mui-focusVisible": { borderColor: c.green, bgcolor: c.selected }, "&.Mui-focusVisible": { outline: `2px solid ${c.white}`, outlineOffset: "2px" }, "&.Mui-disabled": { color: c.text } }}
    >
      {top ? <Box component="span" sx={{ fontSize: phone ? hk.fs[12] : hk.fs[14], color: c.dim, fontWeight: hk.font.weightBold }}>{top}</Box> : null}
      <Box component="span" sx={{ fontSize: phone ? hk.fs[22] : hk.fs[30], fontWeight: hk.font.weightBold, color: tone === c.border ? c.white : tone, overflowWrap: "anywhere" }}>{main}</Box>
      {bottom ? <Box component="span" sx={{ fontSize: phone ? hk.fs[12] : hk.fs[14], color: c.dim }}>{bottom}</Box> : null}
    </ButtonBase>
  );
}

const row = (phone: boolean) => ({ width: "100%", maxWidth: "960px", display: "flex", flexDirection: phone ? "column" : "row", gap: phone ? "10px" : "20px" }) as const;

/** Right answer: open one of three boxes. Keys 1-3 work too. */
export function LootPickScreen({ onPick, ...common }: Common & { onPick: (slot: number) => void }) {
  const { phone, locked } = common;
  useEffect(() => {
    if (locked) return;
    const handler = (event: KeyboardEvent) => {
      const slot = ["1", "2", "3"].indexOf(event.key);
      if (slot >= 0 && !event.ctrlKey && !event.metaKey && !event.altKey) onPick(slot);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [locked, onPick]);
  return (
    <Frame {...common} label="Chọn hộp" title="Đúng rồi! Chọn 1 hộp" hint="Trong hộp có thể là xu, nhân đôi, nhân ba, lệnh hack hoặc không có gì.">
      <Box role="group" aria-label="Ba hộp" sx={row(phone)}>
        {[0, 1, 2].map((slot) => <Card key={slot} phone={phone} disabled={locked} onClick={() => onPick(slot)} main="?" bottom={phone ? `Hộp ${slot + 1}` : `Hộp ${slot + 1} · phím ${slot + 1}`} />)}
      </Box>
    </Frame>
  );
}

/** What the opened box held (the two others stay closed) and how a hack went; goes on by itself. */
export function LootResultScreen({ result, hack, onNext, ...common }: Common & { result: LootResultData; hack: HackResultData | null; onNext: () => void }) {
  const { phone, locked } = common;
  const picked = result.slots[result.pickedSlot];
  useEffect(() => {
    if (locked) return undefined;
    const id = setTimeout(onNext, hack ? HACK_RESULT_MS : BOX_RESULT_MS);
    return () => clearTimeout(id);
  }, [locked, onNext, hack]);
  const title = hack
    ? hack.correct ? `Hack thành công! +${formatNumber(hack.amount)} xu` : "Đoán sai mật khẩu"
    : picked.kind === "EMPTY" ? "Hộp rỗng" : picked.kind === "HACK_COMMAND" ? "Lệnh hack" : `${lootText(picked)}${picked.kind === "DOUBLE" || picked.kind === "TRIPLE" ? ` · +${formatNumber(picked.coins)} xu` : ""}`;
  const hint = hack
    ? hack.correct ? `Bạn lấy ${STEAL_PERCENT}% xu của ${hack.targetName}.` : `${hack.targetName} giữ nguyên xu. Lần sau đoán lại nhé.`
    : picked.kind === "EMPTY" ? "Lần này không có gì." : picked.kind === "HACK_COMMAND" ? "Chưa có ai có xu để hack." : `Bạn đang có ${formatNumber(result.me.coins)} xu.`;
  return (
    <Frame {...common} label="Kết quả mở hộp" title={title} hint={hint}>
      <Box sx={{ ...row(phone), maxWidth: "360px" }}>
        <Card phone={phone} tone={c.yellow} top={`HỘP ${result.pickedSlot + 1}`} main={lootText(picked)} />
      </Box>
      <HackButton disabled={locked} onClick={onNext} fullWidth={phone} sx={{ marginTop: "auto" }}>&gt; CÂU TIẾP</HackButton>
    </Frame>
  );
}

/** One guess at the victim's password. */
export function HackGuessScreen({ guess, onGuess, ...common }: Common & { guess: HackGuessData; onGuess: (option: number) => void }) {
  const { phone, locked } = common;
  const prize = Math.floor((guess.coins * STEAL_PERCENT) / 100);
  return (
    <Frame {...common} label="Đoán mật khẩu" title={`Lệnh hack! Mật khẩu của ${guess.targetName} là gì?`} hint={`Chỉ được đoán 1 lần. Đúng thì lấy ${formatNumber(prize)} xu.`}>
      <Box role="group" aria-label="Các mật khẩu" sx={row(phone)}>
        {guess.options.map((word, option) => <Card key={word} phone={phone} tone={c.cyan} disabled={locked} onClick={() => onGuess(option)} main={word} />)}
      </Box>
    </Frame>
  );
}
