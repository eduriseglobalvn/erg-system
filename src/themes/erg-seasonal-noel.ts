// Christmas look v3 (approved mockup 22/12/2026): a winter-sunset scene. Kept out of erg-enterprise-tokens: seasonal and temporary.
import { noelAuthSx } from "./erg-seasonal-noel-snow";

export const NOEL_ART = "/seasonal/noel/";

export const noel = {
  sky: noelAuthSx.sky.day,
  plum: "#3A2745",
  plumMuted: "#5A4560",
  berry: "#B23A48",
  white: "#FFFFFF",
  ring: "#A02F2A",
  // Staff sidebar and stat cards: shades taken from the banner art (sky, brick wall, spruce, slate roof, dusk).
  skyTop: "#F9DDD8",
  skyMid: "#FFF1E8",
  skyBorder: "#F0D3CC",
  skyHover: "rgba(178, 58, 72, 0.09)",
  berryDark: "#96303D",
  spruce: "#2C6660",
  brick: "#B4503F",
  slate: "#435A70",
  dusk: "#6B4A6B",
  gold: "#E3A92F",
  coral: "#E0645A",
  snowShade: "#C9DCF1",
  ledge: "#EAF2FA",
  script: '"Dancing Script", cursive',
  scriptHref: "https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&display=swap",
  scene: `${NOEL_ART}scene.svg`,
} as const;
