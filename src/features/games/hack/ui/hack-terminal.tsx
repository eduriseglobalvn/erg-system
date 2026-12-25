import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";
import { useEffect, useRef, useState, type FormEvent } from "react";

import type { HackEvent, HackView } from "@/features/games/game-types";
import { hk } from "@/features/games/hack/hack-tokens";
import { Panel, WindowTitle, formatNumber, toHandle } from "@/features/games/hack/ui/hack-ui";
import { useNow } from "@/features/games/use-now";

const c = hk.color;
const LOG_LINES = 7;
const blink = keyframes`50% { opacity: 0; }`;
const still = { "@media (prefers-reduced-motion: reduce)": { animation: "none" } } as const;

export const LAYER_NAMES: Record<string, string> = { SCAN: "QUÉT CỔNG", FIREWALL: "TƯỜNG LỬA", VAULT: "KHO DỮ LIỆU" };
const PACK_NAMES = { SMALL: "gói nhỏ", MEDIUM: "gói vừa", BIG: "gói lớn", RARE: "GÓI HIẾM" } as const;
/** What gives an attack up; the server knows the same words. */
export const SKIP_COMMAND = "bo qua";

export type TermTone = "ok" | "bad" | "info";
const TAGS: Record<TermTone, string> = { ok: "[OK]", bad: "[!!]", info: "[>>]" };
const TONE_COLOR: Record<TermTone, string> = { ok: c.green, bad: c.red, info: c.cyan };

/** One event as the line the terminal prints. */
export function eventLine(event: HackEvent, layers: string[]): { tone: TermTone; text: string } {
  const other = `${event.code ?? ""}${event.name ? ` (${toHandle(event.name)})` : ""}`;
  const gain = `+${formatNumber(event.gain ?? event.amount ?? 0)} MB${event.rush ? " (x2 phút chót)" : ""}`;
  const layer = LAYER_NAMES[layers[event.layer ?? 0]] ?? "";
  switch (event.kind) {
    case "TYPO": return { tone: "bad", text: "lệnh không khớp, gõ lại (không bị trừ gì)" };
    case "LAYER": return { tone: "ok", text: `phá lớp ${layer} · ${gain}` };
    case "VAULT": return { tone: "ok", text: `mở ${layer} · ${PACK_NAMES[event.pack ?? "SMALL"]} ${gain}` };
    case "SKIPPED": return { tone: "info", text: "bỏ qua lệnh tấn công" };
    case "BUSY": return { tone: "info", text: `${other} đang bận, chọn máy khác` };
    case "SENT": return { tone: "info", text: `đã tấn công ${other} · kết quả sẽ báo về` };
    case "STOLE": return { tone: "ok", text: `xâm nhập ${other} thành công · ${gain}` };
    case "FAILED": return { tone: "bad", text: `${other} đã chặn được bạn` };
    case "ALERT": return { tone: "bad", text: `${other} đang xâm nhập máy bạn!` };
    case "BLOCKED": return { tone: "ok", text: `chặn được ${other} · thưởng ${gain}` };
    case "ROBBED": return { tone: "bad", text: `${other} lấy mất ${formatNumber(event.amount ?? 0)} MB của bạn` };
    default: return { tone: "info", text: "" };
  }
}

/** The line to type, lit letter by letter as the student gets it right. */
function TypeGuide({ target, typed }: { target: string; typed: string }) {
  return (
    <Box component="span" aria-label={target} sx={{ fontSize: hk.fs[30], fontWeight: hk.font.weightBold, letterSpacing: "0.08em", whiteSpace: "pre" }}>
      {Array.from(target, (char, index) => {
        const got = typed[index];
        return <Box key={index} component="span" aria-hidden sx={{ color: got === undefined ? c.white : got === char ? c.green : c.red, textDecoration: got !== undefined && got !== char ? "underline" : "none" }}>{char}</Box>;
      })}
    </Box>
  );
}

/** Lower case and no accents while typing, so the guide matches whatever the keyboard is set to. */
export function cleanLine(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, " ").trimStart();
}

type LineInputProps = { label: string; prompt: string; disabled: boolean; hint: string; onSend: (text: string) => void; onTyped?: (text: string) => void; /** The line starts with this letter; keys meant for what was on screen before are dropped. */ startsWith?: string };

/** The prompt line: a real text field, so the keyboard alone plays the game. */
function LineInput({ label, prompt, disabled, hint, onSend, onTyped, startsWith }: LineInputProps) {
  const [text, setText] = useState("");
  const field = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (!disabled) field.current?.focus();
  }, [disabled]);
  const change = (value: string) => {
    const line = cleanLine(value);
    const start = startsWith ? line.indexOf(startsWith) : 0;
    const clean = start < 0 ? "" : line.slice(start);
    setText(clean);
    onTyped?.(clean);
  };
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (disabled || !text.trim()) return;
    onSend(text.trim());
    change("");
  };
  return (
    <Box component="form" onSubmit={send} sx={{ display: "flex", alignItems: "center", gap: "8px", fontSize: hk.fs[20], fontWeight: hk.font.weightBold }}>
      <Box component="span" aria-hidden sx={{ color: c.green, whiteSpace: "nowrap" }}>{prompt}</Box>
      <Box component="input" ref={field} value={text} disabled={disabled} aria-label={label} placeholder={hint} maxLength={24}
        autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send"
        onChange={(event) => change(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Escape") change(""); }}
        sx={{ flex: 1, minWidth: 0, minHeight: "44px", border: 0, borderBottom: `2px solid ${disabled ? c.disabled : c.green}`, bgcolor: "transparent", color: c.white, caretColor: c.green, font: "inherit", outline: "none", "&::placeholder": { color: c.strike }, "&:focus-visible": { borderBottomColor: c.white } }} />
      <Box component="span" aria-hidden sx={{ width: "0.6em", height: "1.1em", bgcolor: disabled ? "transparent" : c.green, animation: `${blink} 1s steps(1) infinite`, ...still }} />
    </Box>
  );
}

type HackTerminalProps = {
  hack: HackView;
  events: (HackEvent & { seq: number })[];
  /** False while a question is up, the room is paused or the connection is down. */
  open: boolean;
  onType: (text: string) => void;
};

/** The student's terminal: what happened, what to type now, and the line to type it on. */
export function HackTerminal({ hack, events, open, onType }: HackTerminalProps) {
  const [typed, setTyped] = useState("");
  const handle = `${hack.code}@erg`;
  const aiming = hack.targets.length > 0;
  const lines = events.slice(-LOG_LINES);
  return (
    <Panel component="section" sx={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
      <WindowTitle>terminal · {handle} · phiên giả lập</WindowTitle>
      <Box role="log" aria-live="polite" aria-label="Nhật ký tấn công" sx={{ padding: "12px 16px 4px", fontSize: hk.fs[15], lineHeight: 1.8, minHeight: `${LOG_LINES * 1.8}em`, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
        {lines.length === 0 ? <Box sx={{ color: c.dim }}>[..] đã nối tới máy chủ mục tiêu · trả lời đúng để tìm lỗ hổng</Box> : null}
        {lines.map((event) => {
          const line = eventLine(event, hack.layers);
          return <Box key={event.seq}><Box component="span" sx={{ color: TONE_COLOR[line.tone], fontWeight: hk.font.weightBold }}>{TAGS[line.tone]}</Box> {line.text}</Box>;
        })}
      </Box>
      <Box sx={{ borderTop: `1px solid ${c.border}`, padding: "12px 16px 14px", display: "flex", flexDirection: "column", gap: "10px" }}>
        {hack.command ? (
          <Box sx={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: "14px", color: c.mint, fontSize: hk.fs[16] }}>
            <span>Lỗ hổng lớp {LAYER_NAMES[hack.layers[hack.layer]]} đã lộ. Gõ lệnh rồi nhấn Enter:</span>
            <TypeGuide target={hack.command} typed={typed} />
          </Box>
        ) : aiming ? (
          <Box sx={{ color: c.mint, fontSize: hk.fs[16] }}>
            Bạn có 1 lệnh tấn công. Gõ mã máy muốn tấn công rồi nhấn Enter (gõ <Box component="b" sx={{ color: c.white }}>{SKIP_COMMAND}</Box> nếu không muốn):
            <Box component="ul" aria-label="Máy có thể tấn công" sx={{ listStyle: "none", margin: "8px 0 0", padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "6px 18px", fontSize: hk.fs[18], fontWeight: hk.font.weightBold }}>
              {hack.targets.map((target) => (
                <Box component="li" key={target.code} sx={{ display: "flex", gap: "12px", color: typed && target.code.startsWith(typed) ? c.green : c.text }}>
                  <Box component="span" sx={{ color: c.yellow }}>{target.code}</Box>
                  <Box component="span" sx={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{toHandle(target.displayName)}</Box>
                  <span>{formatNumber(target.coins)} MB</span>
                </Box>
              ))}
            </Box>
          </Box>
        ) : (
          <Box sx={{ color: c.dim, fontSize: hk.fs[16] }}>Đang dò lỗ hổng lớp {LAYER_NAMES[hack.layers[hack.layer]]}: trả lời đúng câu hỏi để mở khoá lệnh.</Box>
        )}
        <LineInput label="Dòng lệnh" prompt={`${handle}:~$`} disabled={!open || (!hack.command && !aiming)} hint={hack.command ?? (aiming ? hack.targets[0].code : "")} onSend={onType} onTyped={setTyped} />
      </Box>
    </Panel>
  );
}

/** Somebody is breaking in: the block code, the time left and a line of its own, over whatever is on screen. */
export function HackAlarm({ incoming, clockOffsetMs, locked, onType }: { incoming: NonNullable<HackView["incoming"]>; clockOffsetMs: number; locked: boolean; onType: (text: string) => void }) {
  const left = Math.max(0, incoming.endsAt - (useNow(200) + clockOffsetMs));
  const [typed, setTyped] = useState("");
  // The alarm takes the keyboard and hands it back to where the student was.
  const [before] = useState(() => document.activeElement);
  useEffect(() => () => {
    const back = before?.isConnected ? before : document.querySelector('[role="dialog"] input, [role="dialog"]');
    if (back instanceof HTMLElement) back.focus();
  }, [before]);
  return (
    <Box role="alertdialog" aria-label="Máy bạn đang bị tấn công" sx={{ position: "fixed", bottom: "96px", left: "50%", transform: "translateX(-50%)", zIndex: 9, width: "min(720px, calc(100% - 24px))", boxSizing: "border-box", bgcolor: c.errPanel, border: `2px solid ${c.red}`, borderRadius: `${hk.radius.panel}px`, color: c.errText, padding: "12px 16px", display: "flex", flexDirection: "column", gap: "8px" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "12px", fontSize: hk.fs[18], fontWeight: hk.font.weightBold }}>
        <span><Box component="span" sx={{ color: c.red }}>[!!] BÁO ĐỘNG</Box> · {incoming.code} ({toHandle(incoming.name)}) đang xâm nhập máy bạn</span>
        <Box component="span" role="timer" sx={{ color: c.yellow, whiteSpace: "nowrap" }}>{Math.ceil(left / 1000)} giây</Box>
      </Box>
      <Box sx={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: "14px", fontSize: hk.fs[16] }}>
        <span>Gõ mã chặn rồi nhấn Enter:</span>
        <TypeGuide target={incoming.block} typed={typed} />
      </Box>
      <LineInput label="Mã chặn" prompt="chặn>" disabled={locked} hint={incoming.block} onSend={onType} onTyped={setTyped} startsWith={incoming.block[0]} />
    </Box>
  );
}
