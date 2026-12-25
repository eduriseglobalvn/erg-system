/* The student's boat: one pot per homework handed in, empty rings for the places left. */
import { useEffect, useState } from "react";
import Box from "@mui/material/Box";

import { th, thStudentSx } from "@/themes/erg-seasonal-new-year-thuyen";

import { useOnScreen } from "../shared/motion";
import type { StudentBannerProps } from "../types";
import { Art, Img, Place, POTS, Title, useSize } from "./art";

let introPlayed = false;

function River({ w, h, phone, time, state, done, total, more, prevDone, items }: StudentBannerProps & { w: number; h: number }) {
  const [intro] = useState(() => !introPlayed);
  useEffect(() => void (introPlayed = true), []);
  const night = time === "evening";
  const pots = Math.min(6, done);
  const fresh = done > prevDone && pots ? pots - 1 : -1;
  const k = phone ? Math.min(0.55, (w - 8) / 650) : Math.min(0.95, (w - 270) / 872) /* the stern stays right of the words */;
  const x = w - (phone ? 838 : 892) * k;
  const wy = h - (phone ? 24 : 26);
  // Desktop: the bank sits 48px lower so the words stay on open sky.
  const dy = phone ? 0 : 48;
  const qh = phone ? 92 : 132;
  const orchard = phone ? 80 : 136;
  return (
    <Art className={fresh >= 0 ? "th-handin" : intro ? "th-intro" : ""} h={h} radius={14} top={phone ? 20 : 0} w={w}>
      {(clip) => (
        <>
          <g clipPath={clip}>
            {dy ? <rect fill={night ? th.dusk : th.skyBank} height={dy + 2} width={w} /> : null}
            <g transform={`translate(0 ${dy})`}>
              <Img h={h} name={night ? "bg-eve" : "bg-day"} phone={phone} preserveAspectRatio={`${phone ? "xMaxYMid" : "xMinYMid"} slice`} w={w} x={0} y={0} />
            </g>
            {state === "ready" && done === 0 ? <Img h={orchard} name="orchard" phone={phone} w={orchard * 1.75} x={-16} y={h - orchard + 4} /> : null}
          </g>
          {/* Only the bow may break the frame: the left edge cuts. */}
          <clipPath id="th-edge">
            <rect height={h + 90} width={w + 40} x="0" y="-60" />
          </clipPath>
          <g clipPath="url(#th-edge)">
            <Place className="th-mine" clip={clip} fresh={fresh} k={k} labels={items.slice(-pots || items.length).map((item) => item.n)} lamps={night} numbers={17} phone={phone} pots={pots} rings slots={POTS.slice(0, Math.max(pots, Math.min(6, total)))} wy={wy} x={x} />
            {state === "ready" && total > 0 && done === total && !more ? (
              <g clipPath={clip}>
                <Img h={qh} name="quay" phone={phone} w={qh * 1.583} x={w - qh * 1.3} y={h - qh + 8} />
              </g>
            ) : null}
          </g>
          {fresh >= 0 ? <ellipse className="th-ring" cx={x + POTS[fresh]! * k} cy={wy} fill="none" rx={110 * k} ry={17 * k} stroke={th.foam} strokeWidth="2.5" /> : null}
        </>
      )}
    </Art>
  );
}

export default function StudentBanner(props: StudentBannerProps) {
  const { phone, time, greeting, title, detail, next } = props;
  const sx = thStudentSx(phone, time === "evening");
  const [ref, { w, h }] = useSize();
  const onScreen = useOnScreen(ref);
  return (
    <Box component="section" data-testid="new-year-banner" sx={sx.root}>
      <Box sx={sx.copy}>
        <Title sx={sx.greeting} text={greeting} />
        <Box component="h2" sx={sx.title}>{title}</Box>
        {detail || next ? <Box component="p" sx={sx.detail}>{detail || `Bài tiếp: ${next!.title}`}</Box> : null}
        {!detail && next?.dueLabel ? <Box component="p" sx={sx.detail}>{next.dueLabel}</Box> : null}
      </Box>
      <Box aria-hidden className={onScreen ? undefined : "th-paused"} ref={ref} sx={sx.art}>
        {w > 0 ? <River {...props} h={h} w={w} /> : null}
      </Box>
    </Box>
  );
}
