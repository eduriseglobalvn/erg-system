import { ck } from "@/features/games/climb/climb-tokens";

const c = ck.color;

type Ears = "pointy" | "round" | "long" | "bumps" | "none" | "tuft";

export type ClimberKind = {
  id: string;
  name: string;
  fur: string;
  belly: string;
  /** Helmet and backpack colour. */
  gear: string;
  ears: Ears;
  /** Dark eye patches (the panda). */
  patches?: boolean;
  beak?: boolean;
};

/** ERG's own climbing crew: eight round little animals in helmets, drawn below in plain SVG. */
export const CLIMBERS: readonly ClimberKind[] = [
  { id: "meo", name: "Mèo Cam", ...ck.crew.meo, ears: "pointy" },
  { id: "gau", name: "Gấu Nâu", ...ck.crew.gau, ears: "round" },
  { id: "tho", name: "Thỏ Bông", ...ck.crew.tho, ears: "long" },
  { id: "cao", name: "Cáo Lửa", ...ck.crew.cao, ears: "pointy" },
  { id: "ech", name: "Ếch Xanh", ...ck.crew.ech, ears: "bumps" },
  { id: "cut", name: "Cánh Cụt", ...ck.crew.cut, ears: "none", beak: true },
  { id: "truc", name: "Gấu Trúc", ...ck.crew.truc, ears: "round", patches: true },
  { id: "cu", name: "Cú Tím", ...ck.crew.cu, ears: "tuft", beak: true },
];

export const climberKind = (id: string | null | undefined): ClimberKind => CLIMBERS.find((k) => k.id === id) ?? CLIMBERS[0];

export type ClimberMood = "idle" | "happy" | "oops";

function EarShapes({ kind }: { kind: ClimberKind }) {
  const fill = kind.patches ? c.ink : kind.fur;
  switch (kind.ears) {
    case "pointy":
      return <><path d="M24 30 L28 8 L44 22 Z" fill={fill} /><path d="M76 30 L72 8 L56 22 Z" fill={fill} /></>;
    case "round":
      return <><circle cx="27" cy="20" r="9" fill={fill} /><circle cx="73" cy="20" r="9" fill={fill} /></>;
    case "long":
      return <><ellipse cx="36" cy="8" rx="6" ry="16" fill={fill} /><ellipse cx="64" cy="8" rx="6" ry="16" fill={fill} /><ellipse cx="36" cy="9" rx="2.5" ry="10" fill={c.blush} /><ellipse cx="64" cy="9" rx="2.5" ry="10" fill={c.blush} /></>;
    case "bumps":
      return <><circle cx="34" cy="20" r="9" fill={fill} /><circle cx="66" cy="20" r="9" fill={fill} /></>;
    case "tuft":
      return <><path d="M26 26 L24 10 L40 20 Z" fill={fill} /><path d="M74 26 L76 10 L60 20 Z" fill={fill} /></>;
    default:
      return null;
  }
}

function Face({ kind, mood }: { kind: ClimberKind; mood: ClimberMood }) {
  const eyes = mood === "happy"
    ? <><path d="M35 44 Q40 38 45 44" /><path d="M55 44 Q60 38 65 44" /></>
    : mood === "oops"
      ? <><path d="M36 40 L44 46 M44 40 L36 46" /><path d="M56 40 L64 46 M64 40 L56 46" /></>
      : null;
  return (
    <>
      {kind.patches ? <><ellipse cx="40" cy="43" rx="8" ry="9" fill={c.ink} /><ellipse cx="60" cy="43" rx="8" ry="9" fill={c.ink} /></> : null}
      {eyes ? (
        <g fill="none" stroke={kind.patches ? c.white : c.ink} strokeWidth="3" strokeLinecap="round">{eyes}</g>
      ) : (
        <>
          <circle cx="40" cy="43" r="5" fill={kind.patches ? c.white : c.ink} /><circle cx="60" cy="43" r="5" fill={kind.patches ? c.white : c.ink} />
          <circle cx="41.5" cy="41.5" r="1.6" fill={kind.patches ? c.ink : c.white} /><circle cx="61.5" cy="41.5" r="1.6" fill={kind.patches ? c.ink : c.white} />
        </>
      )}
      <circle cx="30" cy="52" r="4" fill={c.blush} opacity=".7" /><circle cx="70" cy="52" r="4" fill={c.blush} opacity=".7" />
      {kind.beak
        ? <path d="M45 50 L55 50 L50 57 Z" fill={c.sun} />
        : <path d={mood === "happy" ? "M43 52 Q50 61 57 52 Z" : mood === "oops" ? "M44 57 Q50 51 56 57" : "M45 53 Q50 58 55 53"} fill={mood === "happy" ? c.ink : "none"} stroke={c.ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
    </>
  );
}

/** One climber, 100×100 units, feet at the bottom centre. `mood` changes the face; the caller animates the box. */
export function ClimberFigure({ kindId, mood = "idle", size, title }: { kindId: string; mood?: ClimberMood; size: number; title?: string }) {
  const kind = climberKind(kindId);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} style={{ display: "block", overflow: "visible" }}>
      <ClimberShape kind={kind} mood={mood} />
    </svg>
  );
}

/** The drawing itself, for placing a climber inside another SVG (the mountain scene). */
export function ClimberShape({ kind, mood = "idle" }: { kind: ClimberKind; mood?: ClimberMood }) {
  return (
    <g>
      <ellipse cx="50" cy="97" rx="24" ry="3.5" fill={c.ink} opacity=".15" />
      {/* backpack */}
      <rect x="20" y="58" width="60" height="26" rx="10" fill={kind.gear} />
      <EarShapes kind={kind} />
      {/* feet, body, arms */}
      <ellipse cx="40" cy="94" rx="9" ry="5" fill={kind.patches ? c.ink : kind.fur} /><ellipse cx="60" cy="94" rx="9" ry="5" fill={kind.patches ? c.ink : kind.fur} />
      <ellipse cx="50" cy="76" rx="22" ry="19" fill={kind.fur} stroke={c.ink} strokeOpacity=".12" />
      <ellipse cx="50" cy="79" rx="13" ry="13" fill={kind.belly} />
      <ellipse cx="27" cy={mood === "happy" ? 62 : 74} rx="6" ry="9" fill={kind.patches ? c.ink : kind.fur} transform={mood === "happy" ? "rotate(35 27 62)" : undefined} />
      <ellipse cx="73" cy={mood === "happy" ? 62 : 74} rx="6" ry="9" fill={kind.patches ? c.ink : kind.fur} transform={mood === "happy" ? "rotate(-35 73 62)" : undefined} />
      {/* head */}
      <circle cx="50" cy="42" r="26" fill={kind.fur} stroke={c.ink} strokeOpacity=".12" />
      <Face kind={kind} mood={mood} />
      {/* helmet with a lamp */}
      <path d="M24 34 Q26 12 50 12 Q74 12 76 34 Q50 26 24 34 Z" fill={kind.gear} />
      <rect x="22" y="31" width="56" height="5" rx="2.5" fill={c.ink} opacity=".25" />
      <circle cx="50" cy="21" r="5" fill={c.sun} stroke={c.white} strokeWidth="1.5" />
    </g>
  );
}
