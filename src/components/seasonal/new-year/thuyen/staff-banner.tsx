/* The staff home: as many numbered boats still on the river as days left; "Gửi lời chúc" carries a pot ashore first. */
import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";

import { th, thStaffSx, thSvg } from "@/themes/erg-seasonal-new-year-thuyen";

import { createStage, useOnScreen } from "../shared/motion";
import type { StaffBannerProps } from "../types";
import { useWish } from "../shared/use-wish";
import { art, Art, Img, Place, Title, useIds, useSize } from "./art";

let introPlayed = false;
const boatScale = (w: number, phone: boolean) => (phone ? 0.18 : Math.min(0.47, (w - 480) / 1150));

function Scene({ w, h, phone, night, left }: { w: number; h: number; phone: boolean; night: boolean; left: number }) {
  const id = useIds();
  // The horizon sits low enough that both lines of copy stay on open sky.
  const sc = Math.max(w / 1600, phone ? 0.42 : 0.69);
  const hz = phone ? 100 : 162;
  const qh = phone ? 62 : 118;
  const big = boatScale(w, phone);
  // [left edge, waterline, scale]: the near boat first, the one behind second.
  const at = [
    [w - 920 * big - (phone ? 2 : qh * 0.95), h - (phone ? 7 : 12), big],
    [phone ? w - 116 : w - 920 * big - qh * 0.95 - 90, phone ? 92 : h - 28, big * 0.5],
  ] as const;
  const badge = phone ? 8 : 12;
  return (
    <>
      <rect fill={night ? th.dusk : th.skyDay} height={h} width={w} />
      <Img h={400 * sc} name={night ? "bg-eve" : "bg-day"} phone={phone} w={1600 * sc} x={0} y={hz - 218 * sc} />
      {night ? (
        <>
          {/* A plum wash behind the words keeps them readable on the sunset. */}
          <linearGradient id={`${id}scrim`}>
            <stop offset="0" stopColor={thSvg.scrim} stopOpacity=".86" />
            <stop offset=".7" stopColor={thSvg.scrim} stopOpacity=".78" />
            <stop offset="1" stopColor={thSvg.scrim} stopOpacity="0" />
          </linearGradient>
          <rect fill={`url(#${id}scrim)`} height={h} width={w * (phone ? 0.95 : 0.72)} />
        </>
      ) : null}
      <Img filter={night ? `url(#${id}dusk)` : undefined} h={qh} name="quay" phone={phone} w={qh * 1.583} x={w - qh * 1.2} y={h - qh + 8} />
      <ellipse className="th-wave" cx={at[0][0] + 300 * big} cy={at[0][1]} fill="none" rx={380 * big} ry={26 * big} stroke={th.foam} strokeWidth="2" />
      {[1, 0].map((i) => {
        const [x, wy, k] = at[i]!;
        return (
          <g className="th-come" key={i}>
            <g className={i ? "th-bob th-b2" : "th-bob"}>
              <Place k={k} lamps={night} phone={phone} pots={i ? 4 : 6} wy={wy} x={x} />
              {left > i ? (
                <>
                  <circle cx={x + 118 * k} cy={wy - 176 * k} fill={th.red} r={badge} stroke={th.cream} strokeWidth="2" />
                  <text fill={th.cream} fontSize={badge + 2} fontWeight="700" textAnchor="middle" x={x + 118 * k} y={wy - 176 * k + badge * 0.42}>{i + 1}</text>
                </>
              ) : null}
            </g>
          </g>
        );
      })}
    </>
  );
}

export default function StaffBanner({ greeting, phase, daysLeft, phone, time, onWish }: StaffBannerProps) {
  const night = time === "evening";
  const sx = thStaffSx(phone, night);
  const [ref, { w, h }] = useSize();
  const onScreen = useOnScreen(ref);
  const [intro] = useState(() => !introPlayed);
  useEffect(() => void (introPlayed = true), []);
  const send = useWish(onWish);
  const left = phase === "countdown" ? daysLeft : 0;
  const line = left
    ? phone ? `${left} thuyền hoa đang về bến.` : `Còn ${left} thuyền hoa trên đường về bến.`
    : phone ? "Thuyền hoa đã về đủ." : "Thuyền hoa đã về đủ bến. Chúc thầy cô năm mới nhiều niềm vui.";

  const wish = () => send(1100, () => {
    const box = ref.current;
    if (!box || !w) return null;
    const size = phone ? 40 : 96;
    const big = boatScale(w, phone);
    const x0 = w - 920 * big * 0.45 - (phone ? 2 : 112) - size / 2;
    const y0 = h - (phone ? 30 : 56) - size;
    const x1 = w - (phone ? 28 : 54) - size / 2;
    const y1 = h - (phone ? 44 : 84) - size;
    const at = (x: number, y: number, s: number) => `translate(${x}px,${y}px) scale(${s})`;
    const pot = document.createElement("img");
    pot.src = art("pot1", true);
    pot.alt = "";
    pot.width = size;
    Object.assign(pot.style, { position: "absolute", left: "0", top: "0", pointerEvents: "none" });
    box.appendChild(pot);
    const stage = createStage();
    stage.run(pot, [{ transform: at(x0, y0, 1) }, { transform: at((x0 + x1) / 2, Math.min(y0, y1) - size * 0.7, 1.3), offset: 0.5 }, { transform: at(x1, y1 + 4, 1.05), offset: 0.86 }, { transform: at(x1, y1, 1) }], { duration: 950, easing: "ease-in-out", fill: "forwards" });
    return () => {
      stage.finish();
      pot.remove();
    };
  });

  return (
    <Box data-testid="new-year-staff" sx={sx.root}>
      <Box aria-hidden className={onScreen ? undefined : "th-paused"} ref={ref} sx={sx.art}>
        {w > 0 ? (
          <Art className={intro ? "th-intro" : ""} h={h} overflow="hidden" w={w}>
            {() => <Scene h={h} left={left} night={night} phone={phone} w={w} />}
          </Art>
        ) : null}
      </Box>
      <Box sx={sx.copy}>
        <Title component="h2" sx={sx.greeting} text={greeting} />
        <Box component="p" sx={sx.text}>{line}</Box>
        {onWish ? <Button onClick={wish} sx={sx.button} variant="outlined">Gửi lời chúc</Button> : null}
      </Box>
    </Box>
  );
}
