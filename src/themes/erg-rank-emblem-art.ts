// Rank emblem art (Rank v2): 11 shields, viewBox 0 0 120 132. Each tier adds ornament over the one below.
// The colours are artwork, like the tier frames in erg-enterprise-tokens, so they live here under themes/.
// Gradient ids carry the "__U__" marker; ErgRankEmblem swaps it for a per-instance id so emblems on one page never clash.

export type RankEmblemTier = "go" | "sat" | "dong" | "bac" | "vang" | "bk" | "lb" | "kc" | "ct" | "dct" | "td";

const f = (n: number) => Math.round(n * 10) / 10;
const U = "__U__";
const url = (id: string) => `url(#${U}${id})`;

// [light, mid, dark, edge] per tier: shield metal; field = inner plate.
const METAL: Record<RankEmblemTier, [string, string, string, string]> = {
  go: ["#E2B27A", "#B07A45", "#6E4520", "#3F2510"],
  sat: ["#E6EAEF", "#A3ABB5", "#4A515B", "#272C33"],
  dong: ["#FFD3A8", "#E3A06B", "#8A431A", "#4A2008"],
  bac: ["#FFFFFF", "#DCE1E8", "#7C8698", "#3D4553"],
  vang: ["#FFF6C2", "#FFD45C", "#B47A00", "#5E3E00"],
  bk: ["#E6FFFA", "#8FE6D8", "#227A72", "#0E3F3A"],
  lb: ["#B5F2D8", "#3DBE8B", "#18805A", "#0F5A3F"],
  kc: ["#E3EEFF", "#8FB4FF", "#3B6CF0", "#1E2F8A"],
  ct: ["#FFE9F6", "#E07ACB", "#8E2AA8", "#3E0D55"],
  dct: ["#FFC2C6", "#E0484F", "#A11D35", "#6B1024"],
  td: ["#FFF6C2", "#FFD45C", "#C98A04", "#5E3E00"],
};
const FIELD: Record<RankEmblemTier, [string, string]> = {
  go: ["#C8925A", "#7A4A22"],
  sat: ["#8E969F", "#3A4048"],
  dong: ["#D08550", "#7A3612"],
  bac: ["#C3CAD6", "#5E6778"],
  vang: ["#F2B829", "#9A6200"],
  bk: ["#4FC6B6", "#145C55"],
  lb: ["#3DBE8B", "#0F5A3F"],
  kc: ["#5B86FF", "#2A2F9E"],
  ct: ["#B0266B", "#4A1170"],
  dct: ["#A11D35", "#6B1024"],
  td: ["#3B1E8F", "#120A3A"],
};

const S = "M60 24 L96 34 V66 C96 92 81 110 60 122 C39 110 24 92 24 66 V34 Z";
const S2 = "M60 31 L89 39 V66 C89 87 77 102 60 112 C43 102 31 87 31 66 V39 Z";
const SHINE = "M60 31 L31 39 V62 C40 54 50 49 60 47 Z";
const DIAMOND = "M44 66 L52 55 H68 L76 66 L60 92 Z";
const DIAMOND_FACETS = "M44 66 H76 M52 55 L56 66 L60 92 M68 55 L64 66 L60 92 M56 66 L60 55 L64 66";

function grad(id: string, stops: readonly string[], x2 = 0, y2 = 1) {
  return `<linearGradient id="${U}${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops
    .map((c, i) => `<stop offset="${f(i / (stops.length - 1))}" stop-color="${c}"/>`)
    .join("")}</linearGradient>`;
}

function star(cx: number, cy: number, R: number, r: number, n = 5) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (-90 + (180 / n) * i) * (Math.PI / 180);
    const rad = i % 2 ? r : R;
    pts.push(`${f(cx + rad * Math.cos(a))} ${f(cy + rad * Math.sin(a))}`);
  }
  return `M${pts.join(" L")} Z`;
}

function leaf(x1: number, y1: number, x2: number, y2: number, w: number) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  const nx = (-dy / len) * w, ny = (dx / len) * w;
  return `M${f(x1)} ${f(y1)} Q${f(mx + nx)} ${f(my + ny)} ${f(x2)} ${f(y2)} Q${f(mx - nx)} ${f(my - ny)} ${f(x1)} ${f(y1)} Z`;
}

/** n feathers on the left, fanned from up-left to down-left, mirrored to the right; `reach` stretches them. */
function wing(n: number, reach: number, fill: string, stroke: string) {
  let d = "";
  for (let k = 0; k < n; k++) {
    const ry = 44 + k * 10;
    const t = n === 1 ? 0.5 : k / (n - 1);
    d += `<path d="${leaf(28, ry, 26 - reach * (1 - 0.25 * t), ry - 22 + t * 34, 5 + (n - k) * 0.6)}" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>`;
  }
  return `<g>${d}</g><g transform="translate(120 0) scale(-1 1)">${d}</g>`;
}

function crown(fill: string, stroke: string, gem: string, h: number) {
  return `<path d="M42 34 L37 ${12 - h} L50 ${23 - h / 2} L60 ${5 - h} L70 ${23 - h / 2} L83 ${12 - h} L78 34 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/>`
    + `<rect x="41" y="29" width="38" height="6" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`
    + `<circle cx="37" cy="${12 - h}" r="3" fill="${gem}"/><circle cx="60" cy="${5 - h}" r="3.6" fill="${gem}"/><circle cx="83" cy="${12 - h}" r="3" fill="${gem}"/>`;
}

function rays(n: number, len: number, fill: string, opacity: number) {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = ((360 / n) * i) * (Math.PI / 180), w = (360 / n / 4) * (Math.PI / 180);
    const p = (ang: number, r: number) => `${f(60 + r * Math.cos(ang))} ${f(70 + r * Math.sin(ang))}`;
    d += `M60 70 L${p(a - w, len)} L${p(a + w, len)} Z `;
  }
  return `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
}

function hexGem(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (-90 + 60 * i) * (Math.PI / 180);
    pts.push(`${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`);
  }
  return `M${pts.join(" L")} Z`;
}

function sword(rot: number) {
  // Blade pointing down from the hilt at the top; rotated about the field centre.
  return `<g transform="rotate(${rot} 60 70)"><path d="M57 0 H63 V112 L60 124 L57 112 Z" fill="${url("rx-blade")}" stroke="#5E3E00" stroke-width="1"/>`
    + `<rect x="49" y="10" width="22" height="5" rx="2" fill="${url("rm-td")}" stroke="#5E3E00" stroke-width="1"/>`
    + `<circle cx="60" cy="-2" r="4" fill="${url("rm-td")}" stroke="#5E3E00" stroke-width="1"/></g>`;
}

function centre(k: RankEmblemTier) {
  const [light, , , edge] = METAL[k];
  switch (k) {
    case "go":
      return `<path d="M44 52 Q60 56 76 52 M42 66 Q60 71 78 66 M44 82 Q60 86 76 82" stroke="#5A3416" stroke-opacity=".35" stroke-width="2" fill="none"/>`
        + `<path d="M60 96 V72" stroke="#3E6B1F" stroke-width="3.5" stroke-linecap="round"/>`
        + `<path d="${leaf(60, 76, 44, 62, 7)}" fill="#7BC74D" stroke="#2E5E14" stroke-width="1.2"/><path d="${leaf(60, 72, 76, 56, 7)}" fill="#9AD86A" stroke="#2E5E14" stroke-width="1.2"/>`;
    case "sat":
      return [[40, 46], [80, 46], [42, 88], [78, 88]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${light}" stroke="${edge}" stroke-width="1"/>`).join("")
        + `<path d="M46 70 L60 58 L74 70 M46 84 L60 72 L74 84" stroke="${light}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    case "dong":
    case "bac":
    case "vang":
      return (k !== "dong" ? `<circle cx="60" cy="71" r="21" fill="none" stroke="${light}" stroke-opacity=".7" stroke-width="2.5"/>` : "")
        + `<path d="${star(60, 71, 17, 7.5)}" fill="${url(`rx-star-${k}`)}" stroke="${edge}" stroke-width="1.4" stroke-linejoin="round"/>`;
    case "bk":
      return `<path d="${hexGem(60, 71, 18)}" fill="${url("rx-gem-bk")}" stroke="#0E3F3A" stroke-width="1.5"/>`
        + `<path d="${hexGem(60, 71, 9)}" fill="#E6FFFA" opacity=".55"/><path d="M60 53 V62 M60 80 V89 M44.4 62 L52 66.5 M75.6 62 L68 66.5 M44.4 80 L52 75.5 M75.6 80 L68 75.5" stroke="#0E3F3A" stroke-opacity=".5" stroke-width="1"/>`;
    case "lb":
      return `<path d="${hexGem(60, 71, 19)}" fill="${url("rm-lb")}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/><path d="${hexGem(60, 71, 10)}" fill="${light}" opacity=".6"/>`;
    case "kc":
      return `<path d="${DIAMOND}" fill="${url("rx-gem-kc")}" stroke="#1E2F8A" stroke-width="1.6" stroke-linejoin="round"/><path d="${DIAMOND_FACETS}" stroke="#1E2F8A" stroke-opacity=".55" stroke-width="1" fill="none"/><path d="M52 55 L56 66 H44 Z" fill="#fff" opacity=".55"/>`;
    case "ct":
      return `<path d="${DIAMOND}" fill="${url("rx-gem-ct")}" stroke="#3E0D55" stroke-width="1.6" stroke-linejoin="round"/><path d="${DIAMOND_FACETS}" stroke="#3E0D55" stroke-opacity=".55" stroke-width="1" fill="none"/><path d="M52 55 L56 66 H44 Z" fill="#fff" opacity=".6"/>`
        + `<path d="${star(40, 96, 4, 1.6, 4)}" fill="${light}"/><path d="${star(80, 96, 4, 1.6, 4)}" fill="${light}"/>`;
    case "dct":
      return `<path d="${DIAMOND}" fill="${url("rm-dct")}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/><path d="${DIAMOND_FACETS}" stroke="${edge}" stroke-opacity=".55" stroke-width="1" fill="none"/>`
        + `<path d="${star(40, 96, 4, 1.6, 4)}" fill="${light}"/><path d="${star(80, 96, 4, 1.6, 4)}" fill="${light}"/>`;
    case "td":
      return `<circle cx="60" cy="71" r="25" fill="${url("rx-glow")}"/>`
        + `<path d="${star(60, 71, 24, 9, 8)}" fill="${url("rm-td")}" stroke="#5E3E00" stroke-width="1.2" stroke-linejoin="round"/>`
        + `<path d="M48 70 L54 62 H66 L72 70 L60 86 Z" fill="${url("rx-gem-td")}" stroke="#3E0D55" stroke-width="1.4" stroke-linejoin="round"/><path d="M48 70 H72 M54 62 L57 70 L60 86 M66 62 L63 70 L60 86" stroke="#3E0D55" stroke-opacity=".5" stroke-width=".9" fill="none"/><path d="M54 62 L57 70 H48 Z" fill="#fff" opacity=".7"/>`
        + [[38, 50, 3.5], [84, 54, 3], [40, 94, 3], [82, 92, 3.5], [60, 102, 2.6]].map(([x, y, r]) => `<path d="${star(x, y, r, r * 0.38, 4)}" fill="#FFF6C2"/>`).join("");
  }
}

const WINGS: Partial<Record<RankEmblemTier, [number, number]>> = { dong: [1, 10], bac: [2, 14], vang: [3, 18], bk: [3, 20], lb: [3, 21], kc: [4, 22], ct: [4, 25], dct: [4, 26], td: [5, 20] };
const CROWNS: Partial<Record<RankEmblemTier, [string, string, string, number]>> = {
  vang: [url("rm-vang"), "#5E3E00", "#FFF6C2", 0],
  bk: [url("rm-bk"), "#0E3F3A", "#E6FFFA", 0],
  lb: [url("rm-lb"), "#0F5A3F", "#B5F2D8", 1],
  kc: [url("rm-vang"), "#5E3E00", "#8FB4FF", 2],
  ct: [url("rm-vang"), "#5E3E00", "#E07ACB", 3],
  dct: [url("rm-vang"), "#5E3E00", "#E0484F", 3],
  td: [url("rm-td"), "#5E3E00", "#B0266B", 4],
};

function body(k: RankEmblemTier) {
  const edge = METAL[k][3];
  const parts: string[] = [];
  if (k === "ct") parts.push(rays(16, 62, url("rx-ray-ct"), 0.55));
  if (k === "td") parts.push(`<circle cx="60" cy="70" r="60" fill="${url("rx-halo")}"/>`, rays(24, 64, url("rx-ray-td"), 0.9), sword(-38), sword(38), wing(5, 27, url("rx-wing-td2"), "#3E0D55"));
  const w = WINGS[k];
  if (w) parts.push(wing(w[0], w[1], k === "td" ? url("rm-td") : url(`rw-${k}`), edge));
  if (k === "td") {
    parts.push(`<path d="M30 112 Q20 104 22 92" stroke="#2E7D32" stroke-width="2" fill="none"/><path d="M90 112 Q100 104 98 92" stroke="#2E7D32" stroke-width="2" fill="none"/>`
      + [0, 1, 2].map((i) => `<path d="${leaf(28 - i * 2.5, 110 - i * 7, 20 - i * 3, 104 - i * 8, 3)}" fill="#FFD45C" stroke="#5E3E00" stroke-width=".8"/><path d="${leaf(92 + i * 2.5, 110 - i * 7, 100 + i * 3, 104 - i * 8, 3)}" fill="#FFD45C" stroke="#5E3E00" stroke-width=".8"/>`).join(""));
  }
  parts.push(`<path d="${S}" fill="${url(`rm-${k}`)}" stroke="${edge}" stroke-width="2" stroke-linejoin="round"/>`
    + `<path d="${S2}" fill="${url(`rf-${k}`)}" stroke="${edge}" stroke-opacity=".55" stroke-width="1.2"/>`
    + centre(k)
    + `<path d="${SHINE}" fill="#fff" opacity=".18"/>`);
  if (k === "td") parts.push(`<path d="${S}" fill="none" stroke="${url("rm-td")}" stroke-width="4" stroke-linejoin="round"/><path d="${S}" fill="none" stroke="#5E3E00" stroke-width="1" stroke-linejoin="round"/>`);
  const c = CROWNS[k];
  if (c) parts.push(crown(...c));
  return parts.join("");
}

const ALL: RankEmblemTier[] = ["go", "sat", "dong", "bac", "vang", "bk", "lb", "kc", "ct", "dct", "td"];

function gradients(): Map<string, string> {
  const g = new Map<string, string>();
  const add = (id: string, svg: string) => g.set(id, svg);
  for (const k of ALL) {
    const [light, mid, dark] = METAL[k];
    add(`rm-${k}`, grad(`rm-${k}`, [light, mid, dark]));
    add(`rf-${k}`, grad(`rf-${k}`, FIELD[k]));
    add(`rw-${k}`, grad(`rw-${k}`, [light, mid, dark], 1, 1));
    add(`rx-star-${k}`, grad(`rx-star-${k}`, [light, mid, dark]));
  }
  add("rx-gem-bk", grad("rx-gem-bk", ["#E6FFFA", "#8FE6D8", "#227A72"]));
  add("rx-gem-kc", grad("rx-gem-kc", ["#FFFFFF", "#A8C8FF", "#3B6CF0", "#6C3FD1"]));
  add("rx-gem-ct", grad("rx-gem-ct", ["#FFFFFF", "#FFB3E6", "#D0379A", "#6C1F9E"]));
  add("rx-gem-td", grad("rx-gem-td", ["#FFFFFF", "#FFC2EC", "#E0389E", "#7A1FA2"]));
  add("rx-wing-td2", grad("rx-wing-td2", ["#E9C8FF", "#9B4DDB", "#4A1170"], 1, 1));
  add("rx-blade", grad("rx-blade", ["#FFFFFF", "#C9D2DE", "#7C8698"], 1, 0));
  add("rx-ray-ct", grad("rx-ray-ct", ["#FFE08A", "#E07ACB"]));
  add("rx-ray-td", grad("rx-ray-td", ["#FFF6C2", "#FFC93C", "#E07ACB"]));
  add("rx-halo", `<radialGradient id="${U}rx-halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE08A" stop-opacity=".75"/><stop offset=".55" stop-color="#E07ACB" stop-opacity=".28"/><stop offset="1" stop-color="#7A1FA2" stop-opacity="0"/></radialGradient>`);
  add("rx-glow", `<radialGradient id="${U}rx-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF6C2" stop-opacity=".9"/><stop offset="1" stop-color="#FFF6C2" stop-opacity="0"/></radialGradient>`);
  return g;
}

let cache: Record<RankEmblemTier, string> | null = null;

/** Inner SVG markup (only the gradients the emblem uses, then its shapes) with "__U__" in every id; built once on first use. */
export function rankEmblemMarkup(tier: RankEmblemTier): string {
  if (!cache) {
    const g = gradients();
    const built = {} as Record<RankEmblemTier, string>;
    for (const k of ALL) {
      const shapes = body(k);
      const used = new Set([...shapes.matchAll(/url\(#__U__([\w-]+)\)/g)].map((m) => m[1]));
      built[k] = `<defs>${[...used].map((id) => g.get(id) ?? "").join("")}</defs>${shapes}`;
    }
    cache = built;
  }
  return cache[tier];
}

export const RANK_EMBLEM_ID_MARKER = U;
