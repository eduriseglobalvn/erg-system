import type { ReactNode } from "react";
import Box from "@mui/material/Box";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";
import { ergTierCrestTokens, type CrestKey } from "@/themes/erg-tier-crest-tokens";

const ROMAN = ["", "I", "II", "III", "IV"];
const FLAG = "polygon(0 0,100% 0,100% 100%,50% 88%,0 100%)";

/** Avatar with a rank frame on top and a tier banner hanging below it. `division` 1-4 shows as I-IV; no division (Cao thủ, Thách đấu) shows none. */
export function ErgTierCrest({ tier, division, scale = 1, children }: { tier: CrestKey; division?: number | null; scale?: number; children: ReactNode }) {
  const { cloth, light } = ergTierCrestTokens[tier];
  const numeral = tier === "ct" || tier === "td" || tier === "dct" ? "" : (ROMAN[division ?? 0] ?? "");
  return (
    <Box sx={{ flexShrink: 0, height: 108 * scale, width: 76 * scale }}>
      <Box sx={{ height: 108, position: "relative", transform: scale === 1 ? undefined : `scale(${scale})`, transformOrigin: "top left", width: 76 }}>
        <Box sx={{ alignItems: "center", background: `linear-gradient(170deg,${cloth[0]},${cloth[1]} 60%,${cloth[2]})`, clipPath: FLAG, display: "flex", flexDirection: "column", height: 64, left: 19, pt: numeral ? "30px" : "34px", position: "absolute", top: 44, width: 38, "&::before": { border: `1px solid ${light}`, clipPath: FLAG, content: '""', inset: 2, opacity: 0.6, position: "absolute" } }}>
          <Box alt="" component="img" src={`/rank-frames/emblem-${tier}.webp`} sx={{ height: 20, width: 20 }} />
          {numeral ? <Box component="span" sx={{ ...t.type.microStrong, color: light, fontWeight: "fontWeightBold", lineHeight: "14px" }}>{numeral}</Box> : null}
        </Box>
        <Box sx={{ height: 36, left: 20, position: "absolute", top: 20.5, width: 36, "& > *": { height: "100%", width: "100%" } }}>{children}</Box>
        <Box alt="" component="img" src={`/rank-frames/crest-${tier}.webp`} sx={{ height: 76, left: 0, pointerEvents: "none", position: "absolute", top: 0, width: 76 }} />
      </Box>
    </Box>
  );
}
