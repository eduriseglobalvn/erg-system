import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";

import type { HackAttack, HackMachine } from "@/features/games/game-types";
import { hk } from "@/features/games/hack/hack-tokens";
import { formatNumber, toHandle } from "@/features/games/hack/ui/hack-ui";

const c = hk.color;
const W = 1000;
const H = 560;
const CENTRE = { x: W / 2, y: H / 2 };
/** Beyond this many machines the ring is doubled and the names are left to the board. */
const ONE_RING = 20;
const LAYERS = 3;
/** Attacks still drawn; each fades by itself. */
const SHOWN = 6;
const SHOWN_CALM = 3;

const fade = keyframes`0% { opacity: 1; } 70% { opacity: 1; } 100% { opacity: 0; }`;
const draw = keyframes`from { stroke-dashoffset: 1; }`;
const alarm = keyframes`50% { opacity: .2; }`;
// Without motion the latest few attacks simply stay on the map.
const once = (ms: number) => ({ animation: `${fade} ${ms}ms linear forwards`, "@media (prefers-reduced-motion: reduce)": { animation: "none" } });

/** Where machine `index` of `count` stands: on one ring, or alternating between two when the class is large. */
export function machineSpot(index: number, count: number) {
  const angle = (index / Math.max(1, count)) * Math.PI * 2 - Math.PI / 2;
  const inner = count > ONE_RING && index % 2 === 1;
  return { x: CENTRE.x + Math.cos(angle) * (inner ? 300 : 430), y: CENTRE.y + Math.sin(angle) * (inner ? 150 : 225) };
}

type AttackMapProps = { machines: HackMachine[]; attacks: (HackAttack & { seq: number })[]; calm?: boolean };

/**
 * The class as a network around the pretend server: every machine with its progress, and each attack as a line
 * from the attacker to the victim. Plain SVG and CSS: nothing is drawn per frame.
 */
export function AttackMap({ machines, attacks, calm = false }: AttackMapProps) {
  const spots = new Map(machines.map((machine, index) => [machine.playerId, machineSpot(index, machines.length)]));
  // A sent attack is drawn until its outcome arrives; the outcome replaces it.
  const settled = (sent: HackAttack & { seq: number }) => attacks.some(({ from, to, state, seq }) => state !== "SENT" && seq > sent.seq && from === sent.from && to === sent.to);
  const lines = attacks.filter((attack) => attack.state !== "SENT" || !settled(attack)).slice(calm ? -SHOWN_CALM : -SHOWN);
  const named = machines.length <= ONE_RING;
  return (
    <Box component="svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Bản đồ tấn công: ${machines.length} máy`} sx={{ display: "block", width: "100%", height: "100%", minHeight: 0, fontFamily: "inherit" }}>
      {machines.map((machine) => {
        const spot = spots.get(machine.playerId);
        return spot ? <line key={machine.playerId} x1={spot.x} y1={spot.y} x2={CENTRE.x} y2={CENTRE.y} stroke={machine.online ? c.border : c.disabled} strokeWidth={1.5} strokeDasharray="4 6" /> : null;
      })}
      <rect x={CENTRE.x - 86} y={CENTRE.y - 40} width={172} height={80} rx={hk.radius.panel} fill={c.panel} stroke={c.green} strokeWidth={3} />
      <text x={CENTRE.x} y={CENTRE.y - 6} textAnchor="middle" fill={c.green} fontSize={hk.fs[20]} fontWeight={hk.font.weightBold}>MÁY CHỦ</text>
      <text x={CENTRE.x} y={CENTRE.y + 20} textAnchor="middle" fill={c.dim} fontSize={hk.fs[14]}>giả lập</text>
      {lines.map((attack) => {
        const from = spots.get(attack.from);
        const to = spots.get(attack.to);
        if (!from || !to) return null;
        const color = attack.state === "SENT" ? c.red : attack.state === "STOLE" ? c.yellow : c.cyan;
        const label = attack.state === "STOLE" ? `-${formatNumber(attack.amount ?? 0)} MB` : attack.state === "BLOCKED" ? "ĐÃ CHẶN" : "";
        return (
          <Box component="g" key={attack.seq} sx={once(attack.state === "SENT" ? 10_000 : 4_000)}>
            <Box component="line" x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={color} strokeWidth={attack.state === "SENT" ? 3 : 5} strokeLinecap="round" pathLength={1} strokeDasharray={1} sx={{ animation: `${draw} 500ms ease-out`, "@media (prefers-reduced-motion: reduce)": { animation: "none" } }} />
            {label ? <text x={to.x} y={to.y + 54} textAnchor="middle" fill={color} stroke={c.bg} strokeWidth={5} paintOrder="stroke" fontSize={hk.fs[18]} fontWeight={hk.font.weightBold}>{label}</text> : null}
          </Box>
        );
      })}
      {machines.map((machine) => {
        const spot = spots.get(machine.playerId);
        if (!spot) return null;
        const tone = !machine.online ? c.strike : machine.alarm ? c.red : c.green;
        return (
          <g key={machine.playerId} opacity={machine.online ? 1 : 0.5}>
            <title>{`${machine.code} ${machine.displayName}: ${formatNumber(machine.coins)} MB, đã phá ${machine.servers} máy chủ`}</title>
            {machine.alarm ? <Box component="circle" cx={spot.x} cy={spot.y} r={30} fill="none" stroke={c.red} strokeWidth={3} sx={{ animation: `${alarm} 600ms ease-in-out infinite`, "@media (prefers-reduced-motion: reduce)": { animation: "none" } }} /> : null}
            <circle cx={spot.x} cy={spot.y} r={22} fill={c.panel} stroke={tone} strokeWidth={3} />
            <text x={spot.x} y={spot.y + 5} textAnchor="middle" fill={c.white} fontSize={hk.fs[14]} fontWeight={hk.font.weightBold}>{machine.code}</text>
            {Array.from({ length: LAYERS }, (_, layer) => <circle key={layer} cx={spot.x - 10 + layer * 10} cy={spot.y + 31} r={3.5} fill={layer < machine.layer ? c.green : c.disabled} />)}
            {named ? <text x={spot.x} y={spot.y - 30} textAnchor="middle" fill={c.text} stroke={c.bg} strokeWidth={4} paintOrder="stroke" fontSize={hk.fs[13]}>{toHandle(machine.displayName).slice(0, 12)}</text> : null}
          </g>
        );
      })}
    </Box>
  );
}
