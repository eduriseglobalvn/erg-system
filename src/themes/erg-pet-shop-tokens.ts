// Game-shop palette for the student PET shop. Kept out of erg-enterprise-tokens so it ships only in the lazy shop chunk, not the app shell.
export const ergPetShopTokens = {
  hero: "radial-gradient(1.5px 1.5px at 18% 22%,rgba(255,255,255,.8),transparent),radial-gradient(1px 1px at 62% 14%,rgba(255,255,255,.7),transparent),radial-gradient(1.5px 1.5px at 82% 38%,rgba(255,255,255,.6),transparent),radial-gradient(1px 1px at 36% 70%,rgba(255,255,255,.5),transparent),radial-gradient(120% 140% at 0% 0%,#3A4FC9 0%,#25307E 45%,#1B1F4D 100%)",
  heroInk: "#FFFFFF",
  heroGlassHover: "rgba(255,255,255,.2)",
  // The PET's place on top of the shop: a meadow by day, the same one under the stars when it sleeps. The pills on it keep their own ink in every colour scheme.
  rarityLight: { C: "150,205,180", B: "90,165,238", A: "150,110,240", S: "245,175,60" },
  looks: {
    dark: {
      wall: "linear-gradient(180deg,#15161B 0%,#22242D 62%,#2B2E39 100%)", glow: 0.42,
      beams: "linear-gradient(100deg,transparent 30%,rgba(255,255,255,.07) 38%,transparent 47%),linear-gradient(80deg,transparent 53%,rgba(255,255,255,.07) 62%,transparent 70%)",
      floor: "linear-gradient(180deg,#1A1B22 0%,#101116 100%)", plate: "linear-gradient(180deg,#3A3D4A,#23252E)", plateSide: "#0C0D11",
    },
    light: {
      wall: "linear-gradient(180deg,#E9EBF0 0%,#F8F9FB 60%,#FFFFFF 100%)", glow: 0.34,
      beams: "none",
      floor: "linear-gradient(180deg,#E3E6EC 0%,#F1F3F6 100%)", plate: "linear-gradient(180deg,#FFFFFF,#EEF0F4)", plateSide: "#C5CAD4",
    },
    room: {
      wall: "linear-gradient(180deg,#3B2A24 0%,#5A3D30 60%,#6D4A38 100%)", glow: 0.22,
      beams: "radial-gradient(60% 70% at 50% 0%,rgba(255,214,150,.42),transparent),repeating-linear-gradient(90deg,rgba(0,0,0,.14) 0 1px,transparent 1px 64px)",
      floor: "linear-gradient(180deg,#8A5B3C 0%,#5C3A26 100%)", plate: "linear-gradient(180deg,#F3E3CB,#D9BE98)", plateSide: "#7A5232",
    },
  },
  pill: "rgba(255,255,255,.92)",
  pillInk: "#1D1D1F",
  pillMuted: "#5B6474",
  pillShadow: "0 2px 8px rgba(27,31,77,.18)",
  coinInk: "#8A5200",
  // Meters: fullness, level, warmth of an egg, today's coins.
  meter: { food: "linear-gradient(90deg,#FF9A5A,#FF6B5E)", level: "linear-gradient(90deg,#6FA8FF,#7B5CF0)", warm: "linear-gradient(90deg,#FFC94A,#FF7A3D)", coin: "linear-gradient(90deg,#FFD46B,#F5A524)" },
  levelInk: "#7B7FF5",
  levelRing: "0 0 0 4px rgba(123,92,240,.22)",
  coin: { bg: "linear-gradient(180deg,#FFD46B,#F5A524)", ink: "#5A3500", edge: "#C77700" },
  gem: { bg: "linear-gradient(180deg,#A6E4FF,#5AC8FA)", ink: "#003A66", edge: "#2B8FC9" },
  // tint: the backdrop of a card of this rarity, see-through so it also sits on the dark schemes.
  rarity: {
    common: { edge: "#C7C7CC", ink: "#1D1D1F", glow: "#FFFFFF", bg: "#F5F5F7", tint: "linear-gradient(180deg,rgba(120,190,160,.34),rgba(120,190,160,.08))" },
    rare: { edge: "#5AA5EE", ink: "#FFFFFF", glow: "#CFE6FF", bg: "#EBF4FE", tint: "linear-gradient(180deg,rgba(90,165,238,.34),rgba(90,165,238,.08))" },
    epic: { edge: "#8E6BE0", ink: "#FFFFFF", glow: "#E3D6FF", bg: "#F3EDFF", tint: "linear-gradient(180deg,rgba(142,107,224,.34),rgba(142,107,224,.08))" },
    legend: { edge: "#F5A524", ink: "#5A3500", glow: "#FFE7A8", bg: "#FFF6DC", tint: "linear-gradient(180deg,rgba(245,165,36,.34),rgba(245,165,36,.08))" },
  },
  // The PET's speech bubble by the PET's rarity: the tint at its bottom, the name and dots, the answer pills, its shadow.
  bubble: {
    C: { tint: "#F6F8FB", ink: "#5B6B82", pill: "#EEF2F7", shadow: "rgba(90,105,130,.22)" },
    B: { tint: "#F1F7FF", ink: "#3D86D8", pill: "#E3EFFD", shadow: "rgba(90,140,210,.22)" },
    A: { tint: "#F7F2FF", ink: "#7A52D6", pill: "#EEE5FF", shadow: "rgba(130,100,210,.22)" },
    S: { tint: "#FFF8E6", ink: "#B3730A", pill: "#FFF0CC", shadow: "rgba(210,160,60,.24)" },
  },
  bubbleFill: "#FFFFFF",
  bubbleEdge: "rgba(60,90,140,.10)",
  bubbleHeart: "#F58CA6",
  // Event banners over the student pages: one background per kind, and the colour of its white button's text.
  eventBanner: {
    running: { bg: "linear-gradient(110deg,#5B2BD9 0%,#8A3FF0 45%,#E0508F 100%)", ink: "#5B2BD9" },
    soon: { bg: "linear-gradient(110deg,#0B6BCB 0%,#1FA3E0 55%,#35D0BA 100%)", ink: "#0B6BCB" },
    reset: { bg: "linear-gradient(110deg,#B5560A 0%,#E08A00 50%,#F5C542 100%)", ink: "#B5560A" },
    paused: { bg: "linear-gradient(110deg,#3D4756 0%,#5B6B82 100%)", ink: "#3D4756" },
    eggLegend: { bg: "linear-gradient(110deg,#7A3A00 0%,#D98200 45%,#FFD257 100%)", ink: "#B56A00" },
    eggSpeed: { bg: "linear-gradient(110deg,#C2341D 0%,#F0642D 50%,#FFB13D 100%)", ink: "#C2341D" },
    eggSpecies: { bg: "linear-gradient(110deg,#2A1B7A 0%,#6A3FE0 50%,#C86BFA 100%)", ink: "#6A3FE0" },
  },
  eventGlass: "rgba(255,255,255,.2)",
  eventGlassEdge: "rgba(255,255,255,.45)",
  eventDark: "rgba(0,0,0,.26)",
  eventShine: "linear-gradient(90deg,transparent,rgba(255,255,255,.28),transparent)",
  // The rolled eggs' wide cards.
  rolled: {
    random: "radial-gradient(30% 90% at 8% 40%,rgba(255,255,255,.5),transparent),linear-gradient(105deg,#3F6FE0 0%,#7448D8 52%,#B93E98 100%)",
    tet: "radial-gradient(30% 90% at 8% 40%,rgba(255,240,200,.55),transparent),linear-gradient(105deg,#D9480F 0%,#D92D20 55%,#9E1B1B 100%)",
  },
  rolledInk: "#FFFFFF",
  rolledShade: "rgba(20,20,43,.28)",
  rays: "repeating-conic-gradient(rgba(255,214,107,.32) 0 10deg,transparent 10deg 24deg)",
  // The full-screen hatch by the PET's rarity: light = beams, ring and sparks; mid and deep = the scene behind it. No color-mix: iPhone 7 has no support for it.
  hatch: {
    C: { light: "#9FB6D8", mid: "#475876", deep: "#1B2440", sparks: ["#FFFFFF", "#CFE0F7"] },
    B: { light: "#7CC4FF", mid: "#1D539F", deep: "#0F2350", sparks: ["#FFFFFF", "#7CC4FF", "#C9E9FF"] },
    A: { light: "#C39BFF", mid: "#5A2AAA", deep: "#251150", sparks: ["#FFFFFF", "#C39BFF", "#FF9DF0"] },
    S: { light: "#FFD35C", mid: "#A65B12", deep: "#431A08", sparks: ["#FFFFFF", "#FFD35C", "#FF8A2B", "#FFF3B0"] },
  },
  hatchNight: "#0A0C1E",
  hatchInk: "#14142B",
  confetti: ["#F5A524", "#5AA5EE", "#E5484D", "#3FA75A", "#8E6BE0", "#F58BC8"],
} as const;
