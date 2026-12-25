// ERG Hack palette (the HackLab class plan, section 1): navy night, neon green for right and the main
// action, cyan for interaction and passwords, red for danger, yellow for rewards. Only the game routes use
// it (see hack-theme.tsx). Hard-coded hex lives here on purpose: the design-token baseline counts this file
// and nothing else in features/games.
export const HACK_GAME_DISPLAY_NAME = "ERG Hack";

export const hk = {
  color: {
    bg: "#0A0E1A",
    panel: "#111827",
    selected: "#0F2A2A",
    border: "#1F2937",
    dim: "#9CA3AF",
    text: "#E5E7EB",
    white: "#FFFFFF",
    green: "#00FF9C",
    yellow: "#FFD166",
    cyan: "#22D3EE",
    red: "#FF3B5C",
    pink: "#FF8FA3",
    mint: "#B8F5DC",
    disabled: "#1F2937",
    strike: "#6B7280",
    cyanPanel: "#0B2530",
    errPanel: "#2A0E17",
    errText: "#FFE1E7",
    weakPanel: "#1A0D14",
    weakBorder: "#7A2538",
    node: "#1B2A44",
    amberBg: "#141005",
    amberText: "#FFF1CC",
    amberPanel: "#1F1808",
    amberBorder: "#7A5F10",
    amberSoft: "#FFDF8A",
  },
  font: { weightMedium: 500, weightBold: 700 },
  // Font sizes (px) used by the screens, named by their value.
  fs: { 10: 10, 11: 11, 12: 12, 13: 13, 14: 14, 15: 15, 16: 16, 17: 17, 18: 18, 19: 19, 20: 20, 22: 22, 24: 24, 26: 26, 28: 28, 30: 30, 34: 34, 40: 40, 44: 44, 46: 46, 52: 52, 56: 56, 58: 58, 64: 64, 68: 68, 96: 96, 120: 120, 160: 160, 200: 200 },
  radius: { panel: 14, chip: 10, modal: 20 },
} as const;

/** Below this width (px) the narrow layout is used. */
export const HACK_PHONE_MAX_WIDTH = 767;
