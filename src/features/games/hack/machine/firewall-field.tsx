import { useEffect, useRef, type KeyboardEvent } from "react";

import type { DoorState, MachineView } from "@/features/games/game-types";
import fieldUrl from "@/features/games/hack/assets/firewall-field.webp?url";
import { hk } from "@/features/games/hack/hack-tokens";

const FIELD = { width: 1600, height: 900 } as const;

/** Where the name tags sit in the render, in % of the picture (printed by scripts/game-art/firewall/scene.py). */
const SPOTS = {
  me: { x: 42.5, y: 51.2 },
  foes: [{ x: 21.5, y: 39.2 }, { x: 72.2, y: 49.7 }, { x: 77.1, y: 30.5 }, { x: 24.9, y: 23.8 }],
  server: { x: 51.4, y: 4 },
} as const;

const c = hk.color;
const DOOR_COLOR: Record<DoorState, string> = { EMPTY: c.strike, LOCKED: c.cyan, STRONG: c.green, BROKEN: c.red };
const FONT = "'Be Vietnam Pro', sans-serif";
const CARRY_MS = 1100;

type FirewallFieldProps = {
  machine: MachineView;
  onPickTarget: (playerId: string) => void;
  /** Data the bot brings home; `key` plays it once. */
  carry: { key: string; from: string | null } | null;
  /** The question card is over the field: the bot waits. */
  covered: boolean;
};

/** The class network: the rendered field, a tag over each machine with its doors, and the bot carrying data home. */
export function FirewallField({ machine, onPickTarget, carry, covered }: FirewallFieldProps) {
  const cube = useRef<SVGRectElement | null>(null);
  const played = useRef<string | null>(null);
  const foes = machine.targets.slice(0, SPOTS.foes.length);

  useEffect(() => {
    if (!carry || covered || played.current === carry.key) return;
    played.current = carry.key;
    const index = foes.findIndex((foe) => foe.playerId === carry.from);
    const from = at(carry.from === "SYSTEM" ? SPOTS.server : index >= 0 ? SPOTS.foes[index] : SPOTS.me);
    const home = at(SPOTS.me);
    // The bot flies a glowing data cube from a machine (or the class server, "SYSTEM") home.
    cube.current?.animate?.(
      [
        { opacity: 1, transform: `translate(${from.x}px, ${from.y + 60}px) rotate(0deg)` },
        { opacity: 1, transform: `translate(${home.x}px, ${home.y + 90}px) rotate(180deg)` },
      ],
      { duration: CARRY_MS, easing: "ease-in-out" },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the flight starts from the machines on screen when the data arrives
  }, [carry, covered]);

  const { locks, broken } = machine.finale;
  return (
    <svg viewBox={`0 0 ${FIELD.width} ${FIELD.height}`} width="100%" height="100%" style={{ display: "block", fontFamily: FONT }}>
      <image href={fieldUrl} width={FIELD.width} height={FIELD.height} />
      <Tag spot={SPOTS.me} label="Máy của bạn" doors={machine.doors} holes={machine.holes.length} mine />
      {foes.map((foe, index) => (
        <Tag
          key={foe.playerId}
          spot={SPOTS.foes[index]}
          label={foe.shielded ? `${foe.displayName} · đang che` : foe.displayName}
          doors={foe.doors}
          holes={foe.holes}
          dim={foe.shielded}
          onPick={() => onPickTarget(foe.playerId)}
        />
      ))}
      <foreignObject x={0} y={at(SPOTS.server).y} width={FIELD.width} height={60} style={{ pointerEvents: "none" }}>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <span style={{ padding: "6px 14px", fontSize: hk.fs[26], color: c.amberSoft, background: c.amberBg, transform: `translateX(${at(SPOTS.server).x - FIELD.width / 2}px)` }}>
            {locks ? `Máy chủ tổng · ${broken}/${locks} khóa đã phá` : "Máy chủ tổng"}
          </span>
        </div>
      </foreignObject>
      <rect ref={cube} x={-17} y={-17} width={34} height={34} fill={c.green} stroke={c.mint} strokeWidth={3} opacity={0} pointerEvents="none" />
    </svg>
  );
}

type TagProps = { spot: { x: number; y: number }; label: string; doors: readonly DoorState[]; holes: number; mine?: boolean; dim?: boolean; onPick?: () => void };

function Tag({ spot, label, doors, holes, mine, dim, onPick }: TagProps) {
  const { x, y } = at(spot);
  const marks = [...doors.map((door) => DOOR_COLOR[door]), ...Array.from({ length: holes }, () => c.red)];
  const left = -(marks.length * 26) / 2;
  const pick = onPick && {
    role: "button",
    tabIndex: 0,
    "aria-label": `Chọn ${label}`,
    onClick: onPick,
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      onPick();
    },
    style: { cursor: "pointer" },
  };
  return (
    <g transform={`translate(${x} ${y - 12})`} {...pick}>
      {onPick && <rect x={-110} y={-32} width={220} height={64} fill="transparent" />}
      <text y={-6} textAnchor="middle" fontSize={mine ? hk.fs[24] : hk.fs[22]} fontWeight="bold" fill={mine ? c.yellow : c.white} opacity={dim ? 0.6 : 1}>
        {label}
      </text>
      {marks.map((color, index) =>
        index >= doors.length ? (
          <circle key={index} cx={left + index * 26 + 11} cy={14} r={8} fill={color} />
        ) : (
          <rect key={index} x={left + index * 26} y={4} width={22} height={20} rx={4} fill={color} />
        ),
      )}
    </g>
  );
}

function at(spot: { x: number; y: number }) {
  return { x: (spot.x / 100) * FIELD.width, y: (spot.y / 100) * FIELD.height };
}
