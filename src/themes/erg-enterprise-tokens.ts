import { ergSchemeRefs } from "./erg-color-schemes";

export const ergEnterpriseTokens = {
  // Themed: each value is `var(--erg-color-…, <light value>)` so it follows the student's scheme (erg-color-schemes.ts).
  // For colour math use `ergAlpha`; where CSS variables cannot reach (SVG attributes, chart props) use `ergLightColor`.
  color: ergSchemeRefs.color,
  // "Thi đua" podium (design H03): gold / silver / bronze for ranks 1-3.
  medal: { gold: "#C98A04", silver: "#8A94A6", bronze: "#B4632B" },
  // Podium arena (design H08 / H03b): spinning rays, confetti, and lid + face + ink per place (1, 2, 3).
  podium: {
    arena: `linear-gradient(180deg,${ergSchemeRefs.color.primarySofter} 0,${ergSchemeRefs.color.surface} 55%)`,
    rays: "repeating-conic-gradient(from 0deg,rgba(201,138,4,.10) 0 6deg,rgba(201,138,4,0) 6deg 18deg)",
    raysMask: "radial-gradient(circle,#000 0,transparent 60%)",
    confetti: { blue: "#0071E3", gold: "#C98A04", fire: "#EA580C", green: "#16A34A" },
    ranks: [
      { lid: "linear-gradient(#FFF8E1,#FBE7A8)", face: "linear-gradient(#F9E3A0,#EFC85E)", ink: "#7A5A00" },
      { lid: "linear-gradient(#F7F8FA,#E6E9EE)", face: "linear-gradient(#E3E7ED,#CDD3DC)", ink: "#5B6474" },
      { lid: "linear-gradient(#FDF1E8,#F4D9C5)", face: "linear-gradient(#F3D6C1,#E5B593)", ink: "#7C3A12" },
    ],
    fire: "#EA580C",
  },
  // PET game shop (design "Cửa hàng game"): night hero, coin/gem price buttons, rarity frames, reveal burst.
  shop: {
    hero: "radial-gradient(1.5px 1.5px at 18% 22%,rgba(255,255,255,.8),transparent),radial-gradient(1px 1px at 62% 14%,rgba(255,255,255,.7),transparent),radial-gradient(1.5px 1.5px at 82% 38%,rgba(255,255,255,.6),transparent),radial-gradient(1px 1px at 36% 70%,rgba(255,255,255,.5),transparent),radial-gradient(120% 140% at 0% 0%,#3A4FC9 0%,#25307E 45%,#1B1F4D 100%)",
    heroInk: "#FFFFFF",
    heroMuted: "rgba(255,255,255,.72)",
    heroGlass: "rgba(255,255,255,.12)",
    heroGlassHover: "rgba(255,255,255,.2)",
    pedestal: "radial-gradient(closest-side,#7FA7FF,#3A4FC9 70%,transparent)",
    daily: "linear-gradient(90deg,#FFC94A,#F5A524)",
    coinText: "#FFD46B",
    coinShadow: "0 2px 0 #C77700",
    coin: { bg: "linear-gradient(180deg,#FFD46B,#F5A524)", ink: "#5A3500", edge: "#C77700" },
    gem: { bg: "linear-gradient(180deg,#A6E4FF,#5AC8FA)", ink: "#003A66", edge: "#2B8FC9" },
    rarity: {
      common: { edge: "#C7C7CC", ink: "#1D1D1F", glow: "#FFFFFF", bg: "#F5F5F7" },
      rare: { edge: "#5AA5EE", ink: "#FFFFFF", glow: "#CFE6FF", bg: "#EBF4FE" },
      epic: { edge: "#8E6BE0", ink: "#FFFFFF", glow: "#E3D6FF", bg: "#F3EDFF" },
      legend: { edge: "#F5A524", ink: "#5A3500", glow: "#FFE7A8", bg: "#FFF6DC" },
    },
    rays: "repeating-conic-gradient(rgba(255,214,107,.32) 0 10deg,transparent 10deg 24deg)",
    confetti: ["#F5A524", "#5AA5EE", "#E5484D", "#3FA75A", "#8E6BE0", "#F58BC8"],
  },
  // Type roles without a theme variant: tier name on "Bậc của bạn" (34/700), big rank number in the position ring (30/700).
  type: {
    display: { fontSize: 34, fontWeight: 700, lineHeight: 1.1 },
    ringRank: { fontSize: 30, fontWeight: 700, lineHeight: 1 },
    pageTitle: { fontSize: 28, fontWeight: 600, lineHeight: 1.25, letterSpacing: "-0.01em" },
    pageLead: { fontSize: 15, fontWeight: 400, lineHeight: 1.45 },
    small: { fontSize: 13, fontWeight: 400, lineHeight: 1.45 },
    stat: { fontSize: 26, fontWeight: 700, lineHeight: 1.15, letterSpacing: "-0.02em" },
    label: { fontSize: 12, fontWeight: 600, lineHeight: 1.45 },
    // Schedule boards (AdminCreate etc.): 11/12/13 px steps that have no theme variant.
    micro: { fontSize: 11, fontWeight: 400, lineHeight: 1.45 },
    microStrong: { fontSize: 11, fontWeight: 600, lineHeight: 1.45 },
    note: { fontSize: 12, fontWeight: 400, lineHeight: 1.45 },
    noteMedium: { fontSize: 12, fontWeight: 500, lineHeight: 1.45 },
    smallStrong: { fontSize: 13, fontWeight: 600, lineHeight: 1.45 },
  },
  // Tier name colour (hero title, current ladder step) and hero tint (gradient start + corner glow).
  tierTitle: ergSchemeRefs.tierTitle,
  // Solid line colour per tier: hero segments and the ladder connector up to the current step.
  tierLine: { go: "#8B5A2B", sat: "#5B636E", dong: "#B4632B", bac: "#8A94A6", vang: "#C98A04", bk: "#2E8F86", kc: "#3B6CF0", ct: "#B0266B" },
  tierTint: {
    go: { from: ergSchemeRefs.tierTint.go, glow: "rgba(176,122,69,.25)" },
    sat: { from: ergSchemeRefs.tierTint.sat, glow: "rgba(163,171,181,.3)" },
    dong: { from: ergSchemeRefs.tierTint.dong, glow: "rgba(227,160,107,.25)" },
    bac: { from: ergSchemeRefs.tierTint.bac, glow: "rgba(174,182,195,.3)" },
    vang: { from: ergSchemeRefs.tierTint.vang, glow: "rgba(242,201,76,.28)" },
    bk: { from: ergSchemeRefs.tierTint.bk, glow: "rgba(127,217,205,.28)" },
    kc: { from: ergSchemeRefs.tierTint.kc, glow: "rgba(59,108,240,.2)" },
    ct: { from: ergSchemeRefs.tierTint.ct, glow: "rgba(176,38,107,.2)" },
  },
  // Student tiers (design H15-H18): frame ring, shield emblem and chip fill per tier.
  tier: {
    go: { frame: "repeating-linear-gradient(115deg,#8B5A2B 0 4px,#A9743F 4px 7px,#6E4520 7px 9px)", emblem: "linear-gradient(#B07A45,#6E4520)", chip: "#8B5A2B", ink: "#FFFFFF", glow: "none" },
    sat: { frame: "conic-gradient(from 200deg,#5B636E,#A3ABB5,#4A515B,#8E96A0,#5B636E)", emblem: "linear-gradient(#A3ABB5,#4A515B)", chip: "#5B636E", ink: "#FFFFFF", glow: "none" },
    dong: { frame: "conic-gradient(from 200deg,#9A4E1F,#E3A06B,#8A431A,#D08850,#9A4E1F)", emblem: "linear-gradient(#E3A06B,#8A431A)", chip: "#B4632B", ink: "#FFFFFF", glow: "none" },
    bac: { frame: "conic-gradient(from 200deg,#8A94A6,#F4F6F9,#7C8698,#DCE1E8,#8A94A6)", emblem: "linear-gradient(#F4F6F9,#7C8698)", chip: "linear-gradient(90deg,#DCE1E8,#AEB6C3)", ink: "#3D4553", glow: "none" },
    vang: { frame: "conic-gradient(from 200deg,#B07A00,#FFE08A,#A86F00,#F2C94C,#B07A00)", emblem: "linear-gradient(#FFE08A,#A86F00)", chip: "#C98A04", ink: "#FFFFFF", glow: "0 0 0 2px #FFF3CC" },
    bk: { frame: "conic-gradient(from 200deg,#2E8F86,#B9F3EA,#227A72,#7FD9CD,#2E8F86)", emblem: "linear-gradient(#B9F3EA,#227A72)", chip: "#2E8F86", ink: "#FFFFFF", glow: "0 0 0 2px #DDF7F3" },
    kc: { frame: "conic-gradient(from 200deg,#2D5BD8,#A8C8FF,#6C3FD1,#7FB2FF,#3B6CF0,#C9B6FF,#2D5BD8)", emblem: "linear-gradient(#A8C8FF,#3B6CF0 55%,#6C3FD1)", chip: "linear-gradient(90deg,#2D5BD8,#6C3FD1)", ink: "#FFFFFF", glow: "0 0 0 2px #E3ECFF,0 0 14px rgba(59,108,240,.35)" },
    ct: { frame: "conic-gradient(from 200deg,#7A1FA2,#F2C94C,#B0266B,#FFE08A,#7A1FA2)", emblem: "linear-gradient(#FFE08A,#B0266B 45%,#7A1FA2)", chip: "linear-gradient(90deg,#7A1FA2,#B0266B)", ink: "#FFFFFF", glow: "0 0 0 2px #FBE7FF,0 0 16px rgba(176,38,107,.35)" },
  },
  // Tinted status badges: soft background + dark text of the same hue (plan 7.1).
  statusTint: ergSchemeRefs.statusTint,
  // So dau bai / diem danh (boards DiemDanh, SoDauBai): four attendance tones (fill, ink, selected edge), lag row and neutral pill.
  classLog: {
    present: { bg: "#E8F5EC", color: "#1E6B3A", edge: "#7CC495" },
    late: { bg: "#FFF4E5", color: "#92400E", edge: "#F5B866" },
    absentK: { bg: "#FFEDEA", color: "#B42318", edge: "#F2A39A" },
    absentP: { bg: "#EBF4FE", color: "#004A94", edge: "#9CC7F5" },
    neutral: { bg: "#EDEDF0", color: "#424245" },
    rowAbsent: "#FFF8F7",
    rowLag: "#FFFBF5",
    rowUnsigned: "#FFF7F5",
    placeholder: "#AEAEB2",
  },
  // Lich day (KE_HOACH_LICH_DAY.md 4.3): o/chip da xuat ban, nhap, trung, khong kip di chuyen, nghi. Dung qua schedule-cell-sx.ts.
  schedule: {
    surface: "#FFFFFF",
    published: { bg: "#EBF4FE", text: "#004A94" },
    draft: { stripe: "#EBF4FE", edge: "#0071E3" },
    clash: { bg: "#FFEDEA", text: "#831C1E", edge: "#D92D20", line: "#F5B5AE" },
    disabled: "#AEAEB2",
    warn: { bg: "#FFFBEB", text: "#92400E" },
    neutral: { bg: "#F1F3F5", text: "#4B5563" },
    off: { stripe: "#F1F3F5", stripeAlt: "#E3E3E8" },
    // Period-frame guide shown while dragging (board 6.1 legend): faint tint + dashed top edge.
    guide: { edge: "#B5D4F7" },
    // Event tones of the shared calendar board (replaces the former Google palette).
    tones: {
      blue: { background: "#EBF4FE", border: "#0071E3", text: "#004A94" },
      green: { background: "#DCFAE5", border: "#12B76A", text: "#04250E" },
      indigo: { background: "#E8EAFB", border: "#4F5BD5", text: "#2B3485" },
      purple: { background: "#F0E8FB", border: "#8944D6", text: "#52259A" },
      orange: { background: "#FFFBEB", border: "#F79009", text: "#92400E" },
      pink: { background: "#FDE8F1", border: "#D6457F", text: "#8C1F4E" },
      red: { background: "#FFEDEA", border: "#D92D20", text: "#831C1E" },
      teal: { background: "#DDF4F2", border: "#0F8B8D", text: "#0B5557" },
    },
  },
  // Streak / flame accents (design H08-H18): streak chip, sidebar reminder card.
  fireTint: ergSchemeRefs.fire,
  font: {
    body: '"Be Vietnam Pro", "Public Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    mono: '"JetBrains Mono", "SFMono-Regular", Consolas, monospace',
  },
  // Role radii follow the floating sidebar (KE_HOACH_REFACTOR_UI.md 3.1); xs–xl stay for older code.
  radius: {
    xs: 6,
    sm: 8,
    md: 10,
    lg: 14,
    xl: 18,
    shell: 20,
    card: 14,
    control: 10,
    chip: 999,
  },
  // `float` is the only resting elevation: sidebar card, menus, popovers, phone dock, toasts.
  shadow: ergSchemeRefs.shadow,
  motion: {
    duration: { instant: 100, fast: 160, base: 220, slow: 320 },
    easing: {
      standard: "cubic-bezier(0.2, 0, 0, 1)",
      emphasized: "cubic-bezier(0.16, 1, 0.3, 1)",
      exit: "cubic-bezier(0.3, 0, 1, 1)",
    },
  },
  size: {
    controlSm: 34,
    controlMd: 40,
    controlLg: 46,
    header: 64,
    sidebar: 264,
    // Phone dock capsule (44px buttons + padding + border); see ergMobileDockClearance.
    mobileDock: 56,
    // Icon sizes: inline in text, menu rows, phone dock.
    iconSm: 16,
    iconMd: 20,
    iconLg: 22,
  },
} as const;

export type ErgEnterpriseTokens = typeof ergEnterpriseTokens;
