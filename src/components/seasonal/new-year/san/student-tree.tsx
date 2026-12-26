/* The apricot tree: one red card per hand-in, an empty tag for each branch still waiting. */
import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";

import { sanArt as C, sanStill } from "@/themes/erg-seasonal-new-year-san";

import type { StudentBannerProps } from "../types";
import { Img } from "./art";

const ANCHORS: Array<[number, number]> = [[46, 100], [96, 140], [144, 82], [198, 138], [250, 90], [298, 136]];
const swing = keyframes`0%{opacity:0;transform:translateY(-16px) rotate(-28deg)}30%{opacity:1;transform:translateY(0) rotate(18deg)}55%{transform:rotate(-10deg)}78%{transform:rotate(4deg)}100%{transform:rotate(0)}`;

type Props = Pick<StudentBannerProps, "items" | "done" | "total" | "prevDone" | "phone"> & { sx: object; dim: object };

export function Tree({ items, done, total, prevDone, phone, sx, dim }: Props) {
  const red = items.slice(-ANCHORS.length);
  const empty = Math.max(0, Math.min(ANCHORS.length, total) - red.length);
  const k = phone ? 1.3 : 1;
  const w = 28 * k;
  const h = 38 * k;
  const everyone = total > 0 && done >= total;
  return (
    <Box aria-hidden component="svg" focusable="false" preserveAspectRatio="xMaxYMax meet" sx={sx} viewBox="0 -26 340 316">
      <Box component="g" sx={dim}>
        {everyone ? <Img height={134} name="family" width={168} x={-132} y={156} /> : <Img height={128} name="ba" width={93} x={-34} y={162} />}
        <Img height={316} name={phone ? "tree-ph" : "tree"} width={340} y={-26} />
      </Box>
      {ANCHORS.slice(0, red.length + empty).map(([x, y], i) => {
        const card = red[i];
        const thread = <path d={`M${x} ${y}v12`} fill="none" stroke={C.wood} strokeWidth="1.3" />;
        if (!card) {
          const l = x - 8.5 * k;
          const t = y + 12;
          return (
            <g data-card="waiting" key={`wait-${x}`}>
              {thread}
              <path d={`M${l} ${t + 5}l5 -5h${17 * k - 10}l5 5v${25 * k - 5}h${-17 * k}Z`} fill={C.card} fillOpacity=".92" stroke={C.tag} strokeWidth="1.5" />
              <circle cx={x} cy={t + 7} fill={C.tag} r="1.8" />
              <rect fill={C.woodPale} height="12" rx="1.5" stroke={C.woodEdge} width="6" x={x - 3} y={y - 5} />
            </g>
          );
        }
        return (
          <Box component="g" data-card="done" key={card.id} sx={{ transformBox: "view-box", transformOrigin: `${x}px ${y}px`, ...(card.n > prevDone ? { animation: `${swing} 1.3s ease-out backwards`, [sanStill]: { animation: "none" } } : null) }}>
            {thread}
            <rect fill={C.shade} height={h} opacity=".25" rx="3" width={w} x={x - w / 2 + 2.5} y={y + 13} />
            <rect fill={C.red} height={h} rx="3" stroke={C.redDeep} width={w} x={x - w / 2} y={y + 10} />
            <rect fill="none" height={h - 6} opacity=".75" rx="1.5" stroke={C.cream} strokeWidth=".8" width={w - 6} x={x - w / 2 + 3} y={y + 13} />
            <circle cx={x} cy={y + 11} fill={C.paper} r="2.4" />
            <text fill={C.cream} fontSize={(card.n > 99 ? 13 : 20) * k} fontWeight="700" textAnchor="middle" x={x} y={y + 10 + h / 2 + 7 * k}>{card.n}</text>
          </Box>
        );
      })}
    </Box>
  );
}
