/* Colours, sizes and motion of the New Year's Eve fireworks "Bến sông giao thừa" (approved demo). */

/** Sparks, in the order of `Paint` in eve/show.ts: white, gold, red, cream, amber, jade, rose, ember. */
export const EVE_SPARKS = ["#FFF4D2", "#FFC640", "#FF5238", "#FFEBC4", "#FF9626", "#5FD9A0", "#FF8AA0", "#C4521C"] as const;

/** Canvas and boat paints. */
export const eveInk = {
  sparkCore: "#FFFDF4",
  sky: [[0, "#1c1230"], [0.55, "#38264a"], [1, "#63475f"]],
  /** One dusk-to-night wash over sky and picture: top, half roof, roof, quay, foot. */
  wash: ["rgba(7,4,15,.82)", "rgba(9,5,19,.72)", "rgba(14,7,24,.48)", "rgba(14,7,22,.40)", "rgba(10,5,18,.55)"],
  star: "#FFF1D6",
  mask: "#FFFFFF",
  lampGlow: ["#FFD58A", "#FFB050", "#FF9A30"],
  potShadow: "#2E1308",
  lampStreak: "#FFB860",
  pole: "#6B4430",
  knob: "#F4B82E",
  cord: "#C9A06A",
  lampDark: "#24141c",
  lampEdge: "#8a5a50",
  ribDark: "#4a303c",
  lampLit: "#D9452E",
  ribLit: "#FFD27A",
  band: "#C98A2E",
  tassel: "#C0372B",
  foam: "#E6A766",
} as const;

const night = "#0b0716";
const cream = "#FFF6E4";
const gold = "#F4B82E";
const goldText = "#FFDD7A";
const red = "#A8322A";
const redDeep = "#7E211D";
const halo = "0 2px 10px #07040f, 0 0 26px #07040f";
const outlined = { bgcolor: "rgba(24,12,22,.72)", borderColor: "rgba(255,246,228,.4)", color: cream, minHeight: 44, "&:hover": { bgcolor: "rgba(24,12,22,.9)", borderColor: cream } };
const focus = { "&.Mui-focusVisible": { outline: `3px solid ${gold}`, outlineOffset: 2 } };

export const eveSx = {
  bgcolor: night, color: cream, inset: 0, outline: "none", overflow: "hidden", position: "fixed",
  animation: "ny-eve-in .8s both",
  "& .eve-stage, & .eve-stage canvas, & .eve-stage svg, & .eve-amb": { left: 0, pointerEvents: "none", position: "absolute", top: 0 },
  "& .eve-stage": { height: "100%", width: "100%" },
  // CssBaseline's `box-sizing: inherit` on the SVG's children makes every sway frame restyle them: 10 fps on a slow phone.
  "& .eve-stage *": { boxSizing: "border-box" },
  "& .eve-stage svg": { overflow: "visible" },
  "& .eve-amb": { height: "100%", mixBlendMode: "screen", opacity: 0, width: "100%" },

  "& .lamp .body": { fill: eveInk.lampDark },
  "& .lamp .rib": { stroke: eveInk.ribDark },
  "& .lamp .halo, & .lamp .streak": { opacity: 0, transition: "opacity .35s" },
  "& .lamp.lit .body": { fill: eveInk.lampLit },
  "& .lamp.lit .rib": { stroke: eveInk.ribLit },
  "& .lamp.lit .halo": { opacity: 1 },
  "& .lamp.lit .streak": { opacity: 0.8 },
  "& .lamp.lit .sway": { animation: "ny-eve-sway 2.6s ease-in-out infinite alternate" },

  "& .eve-count": { left: 0, pointerEvents: "none", position: "absolute", right: 0, textAlign: "center", textShadow: "0 2px 18px rgba(6,3,12,.9)" },
  "& .eve-count p": { fontSize: 18, fontWeight: 600, letterSpacing: ".02em", m: 0 },
  "& .eve-count b": { color: goldText, display: "block", fontVariantNumeric: "tabular-nums", fontWeight: "fontWeightBold", lineHeight: 1.05, textShadow: "0 0 34px rgba(244,184,46,.45), 0 3px 14px rgba(6,3,12,.8)" },

  "& .eve-greet": {
    left: 0, opacity: 0, pointerEvents: "none", position: "absolute", px: "16px", right: 0, textAlign: "center", textShadow: halo, transition: "opacity 1s", visibility: "hidden",
    "&::before": { background: "radial-gradient(closest-side, rgba(9,5,18,.72), rgba(9,5,18,0))", bottom: -40, content: '""', left: 0, position: "absolute", right: 0, top: -50, zIndex: -1 },
  },
  "& .eve-greet.on": { opacity: 1, pointerEvents: "auto", visibility: "visible" },
  "& .eve-greet h2": { color: goldText, m: "0 auto 8px", maxWidth: "16em" },
  "& .eve-greet p": { fontSize: 17, lineHeight: 1.5, m: "0 auto 20px", maxWidth: "22em", "& span": { display: "inline-block" } },
  "& .eve-go": { bgcolor: red, border: `1px solid ${gold}`, boxShadow: "0 6px 20px rgba(0,0,0,.45)", color: cream, minHeight: 44, minWidth: 180, textShadow: "none", "&:hover": { bgcolor: redDeep }, ...focus },
  "& .eve-ctrl": { display: "flex", gap: "8px", position: "absolute", right: "calc(10px + env(safe-area-inset-right, 0px))", top: "calc(10px + env(safe-area-inset-top, 0px))", "& button": { ...outlined, ...focus } },
  // a phone held sideways: the words close up, above the lanterns
  "@media (max-height: 460px)": { "& .eve-greet p": { fontSize: 15, margin: "0 auto 8px" }, "& .eve-greet h2": { marginBottom: "4px" } },
  "& .eve-live": { clip: "rect(0 0 0 0)", height: 1, overflow: "hidden", position: "absolute", width: 1 },

  "&.still *": { animation: "none !important", transition: "none !important" },
  "&.still": { animation: "none" },
  // The entry animation holds opacity, so it has to go for the transition to run.
  "&.closing": { animation: "none", opacity: 0, pointerEvents: "none", transition: "opacity .5s" },
  "&.closing *": { pointerEvents: "none" },
  "@keyframes ny-eve-in": { from: { opacity: 0 } },
  "@keyframes ny-eve-sway": { from: { transform: "rotate(-5deg)" }, to: { transform: "rotate(5deg)" } },
} as const;

/** The greeting line: size follows the screen. */
export const eveTitleSx = { fontSize: "clamp(28px, min(9.2vw, 7.2vh), 62px)" } as const;
