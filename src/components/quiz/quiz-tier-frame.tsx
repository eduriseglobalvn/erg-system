import Box from "@mui/material/Box";
import type { ReactNode } from "react";

import type { CrestKey } from "@/themes/erg-tier-crest-tokens";

const img = (kind: "corner" | "edge-h" | "edge-v", tier: CrestKey) => `url(/rank-frames/border-${kind}-${tier}.webp)`;

/** Rank frame around the quiz page: 4 corner images + 4 repeating rails (no SVG, so it stretches to any screen). `fixed` pins it to the viewport for pages that scroll. */
export function QuizTierFrame({ tier, fixed = false, children }: { tier: CrestKey | null; fixed?: boolean; children: ReactNode }) {
  if (!tier) return <>{children}</>;
  const corner = (name: "tl" | "tr" | "bl" | "br") => ({
    backgroundImage: img("corner", tier), backgroundRepeat: "no-repeat", backgroundSize: "100% 100%", height: "var(--c)", position: "absolute", width: "var(--c)",
    ...{ tl: { left: 0, top: 0 }, tr: { right: 0, top: 0, transform: "scaleX(-1)" }, bl: { bottom: 0, left: 0, transform: "scaleY(-1)" }, br: { bottom: 0, right: 0, transform: "scale(-1,-1)" } }[name],
  });
  // Rail tile is 4:1 (512x128), so its short side --sh is a quarter of the tile length --u.
  const railH = (edge: "t" | "b") => ({
    backgroundImage: img("edge-h", tier), backgroundRepeat: "repeat-x", backgroundSize: "var(--u) 100%", height: "var(--sh)", left: "var(--c)", position: "absolute", right: "var(--c)",
    ...(edge === "t" ? { top: "calc(var(--rail) - var(--sh) / 2)" } : { bottom: "calc(var(--rail) - var(--sh) / 2)", transform: "scaleY(-1)" }),
  });
  const railV = (edge: "l" | "r") => ({
    backgroundImage: img("edge-v", tier), backgroundRepeat: "repeat-y", backgroundSize: "100% var(--u)", bottom: "var(--c)", position: "absolute", top: "var(--c)", width: "var(--sh)",
    ...(edge === "l" ? { left: "calc(var(--rail) - var(--sh) / 2)" } : { right: "calc(var(--rail) - var(--sh) / 2)", transform: "scaleX(-1)" }),
  });
  return (
    <Box
      data-testid="quiz-tier-frame"
      sx={{
        "--c": { xs: "88px", sm: "128px", lg: "176px" },
        "--u": "calc(var(--c) / 2.5)", "--rail": "calc(var(--c) * .19)", "--sh": "calc(var(--u) * .25)", "--pad": "calc(var(--rail) + 10px)",
        boxSizing: "border-box", minHeight: fixed ? undefined : "100%", height: fixed ? undefined : "100%", p: "var(--pad)", position: "relative", width: "100%",
      }}
    >
      {children}
      <Box aria-hidden sx={{ inset: 0, pointerEvents: "none", position: fixed ? "fixed" : "absolute", zIndex: 2 }}>
        <Box sx={corner("tl")} /><Box sx={corner("tr")} /><Box sx={corner("bl")} /><Box sx={corner("br")} />
        <Box sx={railH("t")} /><Box sx={railH("b")} /><Box sx={railV("l")} /><Box sx={railV("r")} />
      </Box>
    </Box>
  );
}
