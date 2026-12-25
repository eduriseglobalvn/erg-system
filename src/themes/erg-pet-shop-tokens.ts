// Game-shop palette for the student PET shop. Kept out of erg-enterprise-tokens so it ships only in the lazy shop chunk, not the app shell.
export const ergPetShopTokens = {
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
  rays: "repeating-conic-gradient(rgba(255,214,107,.32) 0 10deg,transparent 10deg 24deg)",
  confetti: ["#F5A524", "#5AA5EE", "#E5484D", "#3FA75A", "#8E6BE0", "#F58BC8"],
} as const;
