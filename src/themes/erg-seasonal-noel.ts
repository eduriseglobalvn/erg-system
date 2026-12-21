// Christmas look (approved mockup 22/12/2026). Kept out of erg-enterprise-tokens: seasonal and temporary.
export const noel = {
  red: "#A9141F",
  redDeep: "#8C0F19",
  redBright: "#C62835",
  blush: "#FFE3E5",
  snow: "#F7DADD",
  white: "#FFFFFF",
  gold: "#FFD166",
  ink: "#2A1114",
  bulbs: ["#FFD166", "#FFFFFF", "#7BE0A8", "#9CD3FF"],
  script: '"Dancing Script", cursive',
  greetingSx: { fontFamily: '"Dancing Script", cursive', fontSize: 40, lineHeight: 1.2 },
  scriptHref: "https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&display=swap",
} as const;

/** For the parts styled from the MUI palette, which holds fixed hex and ignores the variables below. Menus are portals and keep their own look. */
export const noelSidebarSx = {
  backgroundColor: noel.red,
  "& .MuiTypography-root, & .MuiIconButton-root, & .MuiButtonBase-root > .MuiSvgIcon-root": { color: noel.white },
} as const;

/** Re-tints everything under one element: tokens and the MUI palette both read these variables. */
export const noelSidebarVars = {
  "--erg-color-surface": noel.red,
  "--erg-color-surfaceSubtle": "rgba(255,255,255,0.14)",
  "--erg-color-primary": noel.white,
  "--erg-color-primaryHover": noel.blush,
  "--erg-color-primarySofter": "rgba(255,255,255,0.14)",
  "--erg-color-onPrimary": noel.red,
  "--erg-color-text": noel.white,
  "--erg-color-textSecondary": noel.blush,
  "--erg-color-textMuted": noel.blush,
  "--erg-color-navText": noel.blush,
  "--erg-color-border": "rgba(255,255,255,0.22)",
  "--erg-color-divider": "rgba(255,255,255,0.18)",
} as const;
