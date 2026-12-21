import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { keyframes } from "@mui/material/styles";

import type { NoelPhase } from "@/domain/seasonal/noel-season";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { noel } from "@/themes/erg-seasonal-noel";

const fall = keyframes`to { transform: translate(24px, 105vh); }`;
const STILL = "@media (prefers-reduced-motion: reduce)";

type Art = "santa" | "tree" | "snowman" | "gift" | "bell" | "star";

/** Fluent Emoji 3D (Microsoft, MIT), vendored in public/seasonal/noel. */
export function NoelArt({ name, width, sx }: { name: Art; width: number; sx?: object }) {
  return <Box alt="" aria-hidden component="img" src={`/seasonal/noel/${name}.png`} sx={{ pointerEvents: "none", position: "absolute", width, ...sx }} />;
}

export function NoelLights() {
  return (
    <Box aria-hidden data-testid="noel-lights" sx={{ bgcolor: noel.red, flexShrink: 0, height: 24, overflow: "hidden" }}>
      <svg height="24" width="2400">
        {Array.from({ length: 40 }, (_, i) => (
          <g key={i}>
            <path d={`M${i * 60} 1q30 14 60 0`} fill="none" stroke={noel.ink} strokeWidth="1.5" />
            <ellipse cx={i * 60 + 30} cy="15" fill={noel.bulbs[i % noel.bulbs.length]} rx="4" ry="6" />
          </g>
        ))}
      </svg>
    </Box>
  );
}

/** Full-screen scene behind the sign-in card. */
export function NoelLoginScene() {
  return (
    <Box aria-hidden sx={{ inset: 0, overflow: "hidden", pointerEvents: "none", position: "absolute" }}>
      {Array.from({ length: 32 }, (_, i) => (
        <Box
          key={i}
          sx={{
            animation: `${fall} ${9 + (i % 6) * 2}s linear ${-((i * 11) % 17)}s infinite`,
            bgcolor: noel.white,
            borderRadius: "50%",
            height: 3 + (i % 4),
            left: `${(i * 37) % 100}%`,
            opacity: 0.85,
            position: "absolute",
            top: -12,
            width: 3 + (i % 4),
            [STILL]: { display: "none" },
          }}
        />
      ))}
      <Box component="svg" preserveAspectRatio="none" sx={{ bottom: 0, height: 160, left: 0, position: "absolute", width: "100%" }} viewBox="0 0 1440 200">
        <path d="M0 90C240 30 420 130 720 96S1200 20 1440 76V200H0Z" fill={noel.snow} />
        <path d="M0 140C300 90 520 170 820 140S1220 100 1440 136V200H0Z" fill={noel.white} />
      </Box>
      <Box sx={{ display: { xs: "none", md: "block" } }}>
        <NoelArt name="tree" sx={{ bottom: 80, left: "3%" }} width={240} />
        <NoelArt name="santa" sx={{ bottom: 72, left: "17%" }} width={210} />
        <NoelArt name="gift" sx={{ bottom: 48, left: "14%" }} width={104} />
        <NoelArt name="snowman" sx={{ bottom: 72, right: "5%" }} width={200} />
        <NoelArt name="gift" sx={{ bottom: 44, right: "20%" }} width={84} />
      </Box>
    </Box>
  );
}

/** Countdown (or greeting) card on the admin home. */
export function NoelHero({ phase, note }: { phase: NoelPhase; note?: string }) {
  const today = new Date().getDate();
  return (
    <Box component="section" sx={{ bgcolor: noel.redBright, borderRadius: `${t.radius.shell}px`, color: noel.white, minHeight: 180, overflow: "hidden", p: 3, position: "relative" }}>
      <link href={noel.scriptHref} precedence="default" rel="stylesheet" />
      <Box sx={{ maxWidth: { md: "60%" }, position: "relative", zIndex: 1 }}>
        <Typography component="h2" sx={noel.greetingSx} variant="h1">
          {phase === "day" ? "Giáng sinh an lành!" : `Còn ${Math.max(25 - today, 1)} ngày tới Noel`}
        </Typography>
        <Typography sx={{ color: noel.blush, mt: 1 }}>{note ?? "ERG chúc thầy cô một mùa lễ ấm áp."}</Typography>
      </Box>
      <Box sx={{ display: { xs: "none", md: "block" } }}>
        <NoelArt name="tree" sx={{ bottom: 12, right: 200 }} width={120} />
        <NoelArt name="santa" sx={{ bottom: -8, right: 24 }} width={180} />
        <NoelArt name="gift" sx={{ bottom: 0, right: 170 }} width={70} />
        <NoelArt name="star" sx={{ right: 300, top: 20 }} width={44} />
      </Box>
    </Box>
  );
}
