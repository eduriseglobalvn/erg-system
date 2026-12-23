import Box from "@mui/material/Box";
import { useEffect, useState, type ReactNode } from "react";

import type { MachineView } from "@/features/games/game-types";
import { FirewallActions, type Act } from "@/features/games/hack/machine/firewall-actions";
import { FirewallField } from "@/features/games/hack/machine/firewall-field";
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

/** The student's machine: the class network and what they can do next. */
export function MachineScreen({ phone, myId, machine, clockOffsetMs, getRemainingMs, locked, onAct, carry, children }: MachineScreenProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const now = useNow();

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
          <Box sx={{ position: "absolute", inset: 0 }}>
            <FirewallField machine={machine} onPickTarget={setPicked} carry={carry} covered={Boolean(children)} />
          </Box>
        </Box>
        <FirewallActions phone={phone} myId={myId} machine={machine} target={target} serverNow={now + clockOffsetMs} locked={locked || Boolean(children)} onPick={setPicked} onAct={onAct} />
      </Box>
      {children}
    </Box>
  );
}
