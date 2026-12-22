import type { NoelTime } from "@/domain/seasonal/noel-season";

import { ergLightColor, ergLightTint } from "./erg-color-schemes";
import { ergEnterpriseTokens as t } from "./erg-enterprise-tokens";
import { noel } from "./erg-seasonal-noel";
import { STILL } from "./erg-seasonal-noel-title";
import { noelTrainSx } from "./erg-seasonal-noel-train";

// The homework player's Christmas look: the ticket before starting, the rail while answering, the banner after.
const TEAL = "#0F4C5C";
const CREAM = "#FFF8EC";
/** Below the web player's cut. */
const PHONE = "@media (max-width: 767.95px)";

// The ticket stays cream under every student scheme, so what is printed on it uses the light palette.
const lightVars = Object.fromEntries([
  ...Object.entries(ergLightColor).filter(([, value]) => typeof value === "string").map(([key, value]) => [`--erg-color-${key}`, value]),
  ...Object.entries(ergLightTint).flatMap(([name, tint]) => Object.entries(tint).map(([part, value]) => [`--erg-tint-${name}-${part}`, value])),
]);
const accent = { "--quiz-accent": TEAL, "--quiz-accent-contrast": noel.white };
const ticket = { ...lightVars, ...accent, "--erg-color-primarySofter": "#DDF1F3", backgroundColor: CREAM, "& h1": { color: TEAL } };
const sparkle = (x: number, y: number) => `radial-gradient(circle at ${x}% ${y}%, ${noel.white} 1.5px, transparent 2.5px)`;
/** A few still stars over the evening ground. */
const NIGHT = `${[[3, 16], [11, 58], [27, 7], [52, 12], [71, 5], [88, 34], [95, 71]].map(([x, y]) => sparkle(x, y)).join(", ")}, ${TEAL}`;

export const noelQuizSx = {
  accent,
  nightGround: NIGHT,
  /** Desktop ready card; from 1200px the start button becomes the ticket's stub on the right. */
  hero: {
    ...ticket,
    gap: 2,
    // Facts read across one line, icon beside the figure, so the whole ticket and its button stay on screen.
    "& dl": { display: "flex", flexWrap: "wrap", gap: "8px 28px" },
    "& dl > div": { alignItems: "center", bgcolor: "transparent", columnGap: 1.25, display: "grid", gridTemplateColumns: "auto auto", p: 0 },
    "& dl svg": { fontSize: 30, gridColumn: 1, gridRow: "1 / span 2" },
    "& dl dd": { gridColumn: 2, gridRow: 1 },
    "& dl dt": { gridColumn: 2, gridRow: 2 },
    "@media (min-width: 1200px)": {
      columnGap: 4,
      display: "grid",
      gridTemplateColumns: "minmax(0, 1fr) 250px",
      "& > [data-season-banner]": { gridColumn: "1 / -1" },
      "& > [data-stub]": { borderLeft: `1px dashed ${TEAL}`, flexDirection: "column", gridColumn: 2, gridRow: "2 / span 3", justifyContent: "center", pl: 3, textAlign: "center" },
    },
  },
  phoneHero: ticket,
  /** Phone ready screen in the evening: dark ground behind the cards. */
  phoneNight: { background: NIGHT, "& ul": { color: noel.white } },
  stubTitle: { color: TEAL },
  bannerBleed: (pad: number) => ({ mt: -pad, mx: -pad }),
  greeting: (time: NoelTime) => ({ ...noelTrainSx.greetingPhone, bgcolor: time === "evening" ? "#103F55" : "#6DBECB", color: time === "evening" ? "#FFF6DD" : "#0B2F39", px: 2, py: 0.5, textAlign: "center", "@media (min-width: 768px)": { bgcolor: "transparent", fontSize: 34, left: "3%", p: 0, position: "absolute", zIndex: 4 } }) as const,
  view: (arrival: boolean, time: NoelTime) => ({ bgcolor: time === "evening" ? "#17586B" : "#9ED6DA", height: arrival ? { xs: "auto", md: 180 } : "auto", maxHeight: 270, overflow: "hidden", position: "relative" }) as const,
  /** The result sits in a padded card; on a phone the banner runs to the card's edges. */
  arrival: { [PHONE]: { mx: -4 } },
  /** Phones show the whole picture, edge to edge. */
  world: (arrival: boolean) => ({ aspectRatio: "1120 / 360", mb: arrival ? 0 : "-1px", position: "relative", width: "100%", "@media (min-width: 768px)": { mt: arrival ? "-30px" : 0 } }) as const,
  // On a phone the lamps shrink with the picture: stops are 11.16% of its width apart.
  lamp: (slot: number, done: boolean, next: boolean) => {
    const base = noelTrainSx.lamp(slot, done, false, next);
    return {
      ...base,
      cursor: "default",
      "&::before": done ? { ...noelTrainSx.lamp(slot, true, false, false)["&::before"], animation: "none" } : { display: "none" },
      [PHONE]: {
        aspectRatio: "1",
        height: "auto",
        m: 0,
        transform: "translate(-50%, -50%)",
        width: "11%",
        "&::before": { height: "100%", left: 0, m: 0, top: 0, width: "100%" },
        "& span": { ...base["& span"], borderWidth: "1.5px", fontSize: 11, height: "72%", width: "72%" },
        "& svg": { height: "80%", width: "80%" },
      },
    } as const;
  },
  foot: { bgcolor: CREAM, color: TEAL, px: 2, py: 1, textAlign: "center" },
  rail: { bgcolor: t.color.surface, borderBottom: "1px solid", borderColor: t.color.divider, flexShrink: 0, height: 52, px: { xs: 1.5, md: 3 } },
  track: { height: "100%", position: "relative", "&::before": { borderBottom: `1px solid ${t.color.textMuted}`, borderTop: `2px solid ${t.color.textSecondary}`, bottom: 4, content: '""', height: 4, left: 0, position: "absolute", right: 60 } },
  loco: (share: number) => ({ bottom: 3, left: `calc((100% - 176px) * ${share})`, position: "absolute", transition: "left 300ms ease", width: 132, [STILL]: { transition: "none" } }) as const,
  station: { bottom: 6, position: "absolute", right: 0, width: 60 },
  hills: { display: "block", flexShrink: 0, height: 40, opacity: 0.6, pointerEvents: "none", width: "100%" },
  hillColors: (time: NoelTime) => (time === "evening" ? { back: "#4A8894", pine: "#1B5563", front: "#BFDFE4" } : { back: "#CBE3E6", pine: "#7FB0AE", front: "#E3F0F2" }),
} as const;
