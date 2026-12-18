import Box from "@mui/material/Box";
import { useEffect, useRef, useState, type ReactNode } from "react";

import type { MachineView } from "@/features/games/game-types";
import { FirewallActions, type Act } from "@/features/games/hack/machine/firewall-actions";
import { startFirewall, type FirewallGame } from "@/features/games/hack/machine/start-firewall";
import { hk } from "@/features/games/hack/hack-tokens";
import { formatClock, formatNumber } from "@/features/games/hack/ui/hack-ui";

const c = hk.color;

type MachineScreenProps = {
  phone: boolean;
  myId: string;
  machine: MachineView;
  /** Server time minus Date.now(). */
  clockOffsetMs: number;
  getRemainingMs: (nowMs: number) => number;
  locked: boolean;
  onAct: Act;
  /** Data the bot brings home once the student is back here; `key` plays it once. */
  carry: { key: string; from: string | null } | null;
  /** The question card, over the blurred field. */
  children?: ReactNode;
};

/** Ticks once a second, for the clock and the finale gate. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

/** The student's machine: the 3D class network (Phaser) and what they can do next. */
export function MachineScreen({ phone, myId, machine, clockOffsetMs, getRemainingMs, locked, onAct, carry, children }: MachineScreenProps) {
  const host = useRef<HTMLDivElement | null>(null);
  const game = useRef<FirewallGame | null>(null);
  const played = useRef<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const now = useNow();

  useEffect(() => {
    if (!host.current) return;
    const started = startFirewall(host.current, { onPickTarget: setPicked });
    game.current = started;
    return () => {
      started.destroy();
      game.current = null;
    };
  }, []);

  useEffect(() => {
    game.current?.show(machine);
  }, [machine]);

  useEffect(() => {
    if (!carry || children || played.current === carry.key) return;
    played.current = carry.key;
    game.current?.carryHome(carry.from);
  }, [carry, children]);

  const target = machine.targets.find((t) => t.playerId === picked) ?? machine.targets[0] ?? null;

  return (
    <Box component="main" aria-label="Tường Lửa" sx={{ position: "relative", minHeight: ["100vh", "100dvh"], bgcolor: c.bg, color: c.text, lineHeight: "normal", display: "flex", flexDirection: "column" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: phone ? "10px" : "20px", flexWrap: "wrap", padding: phone ? "8px 12px" : "10px 24px", borderBottom: `1px solid ${c.border}`, fontSize: phone ? hk.fs[13] : hk.fs[16] }}>
        <Box component="span" sx={{ color: c.green, fontWeight: hk.font.weightBold }}>TƯỜNG LỬA</Box>
        <span>Kho <Box component="span" sx={{ color: c.mint, fontWeight: hk.font.weightBold }}>{formatNumber(machine.banked)}</Box></span>
        <span>Chưa cất <Box component="span" sx={{ color: c.yellow, fontWeight: hk.font.weightBold }}>{formatNumber(machine.unsaved)}</Box></span>
        <span>Lỗ hổng <Box component="span" sx={{ color: machine.holes.length >= machine.maxHoles ? c.red : c.text, fontWeight: hk.font.weightBold }}>{machine.holes.length}/{machine.maxHoles}</Box></span>
        <Box component="span" sx={{ marginLeft: "auto", color: c.yellow, fontWeight: hk.font.weightBold }}>{formatClock(getRemainingMs(now))}</Box>
      </Box>
      <Box sx={{ flex: 1, display: phone ? "flex" : "grid", flexDirection: "column", gridTemplateColumns: "1fr 380px", minHeight: 0 }}>
        <Box sx={{ position: "relative", alignSelf: "center", width: "100%", aspectRatio: "16 / 9", maxHeight: phone ? "45vh" : "100%" }}>
          <Box ref={host} sx={{ position: "absolute", inset: 0, "& canvas": { display: "block" } }} />
        </Box>
        <FirewallActions phone={phone} myId={myId} machine={machine} target={target} serverNow={now + clockOffsetMs} locked={locked || Boolean(children)} onPick={setPicked} onAct={onAct} />
      </Box>
      {children}
    </Box>
  );
}
