/* The gate on the right of the staff banner: two low leaves, couplets, and today's page of the calendar. */
import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";

import { sanArt as C, sanOnce, sanSvgWord } from "@/themes/erg-seasonal-new-year-san";

import type { StaffBannerProps } from "../types";
import { Img } from "./art";

const gateOpen = keyframes`from{transform:scaleX(2.27)}`;
const pageUp = keyframes`from{transform:scaleY(1)}to{transform:scaleY(0)}`;

function Leaf({ hinge, dir }: { hinge: number; dir: 1 | -1 }) {
  const x = dir > 0 ? hinge : hinge - 34;
  return (
    <Box component="g" sx={{ transformBox: "view-box", transformOrigin: `${hinge}px 150px`, ...sanOnce(gateOpen, "1.3s .25s cubic-bezier(.45,0,.2,1) backwards") }}>
      {[0, 1, 2, 3].map((i) => <rect fill={i % 2 ? "currentColor" : C.red} height={72 - i * 2} key={i} rx="2" width="6" x={dir > 0 ? hinge + i * 9 : hinge - i * 9 - 6} y={120 + i * 3} />)}
      <rect fill={C.redDeep} height="7" width="34" x={x} y="135" />
      <rect fill={C.redDeep} height="6" width="34" x={x} y="173" />
    </Box>
  );
}

function Couplet({ x, lines, phone }: { x: number; lines: [string, string]; phone: boolean }) {
  const size = phone ? 15 : 12;
  const w = phone ? 34 : 30;
  return (
    <>
      <path d={`M${x - w / 2} 44l${w} -1l-1 136l${1 - w / 2} -3l${-w / 2} 4Z`} fill={C.red} />
      {lines.map((line, i) => <text fill={C.cream} fontSize={size} key={line} style={sanSvgWord} x={x} y={98 + i * size * 1.7}>{line}</text>)}
    </>
  );
}

type Props = Pick<StaffBannerProps, "date" | "daysLeft" | "phase" | "phone" | "time"> & { sx: object; dim: object };

export function Gate({ date, daysLeft, phase, phone, time, sx, dim }: Props) {
  const day = phase === "day";
  const before = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1).getDate();
  return (
    <Box aria-hidden component="svg" focusable="false" preserveAspectRatio="xMaxYMax meet" sx={sx} viewBox={phone ? "12 0 316 200" : "0 0 340 200"}>
      <Img height={200} name={time === "evening" ? "gate-eve" : "gate"} width={340} />
      <Box component="g" sx={dim}>
        <path d="M148 52L170 30L192 52" fill="none" stroke={C.wood} strokeWidth="1.5" />
        <circle cx="170" cy="30" fill={C.wood} r="3" />
        <rect fill={C.shade} height="104" opacity=".22" rx="5" width="92" x="126" y="54" />
        <rect fill={C.paper} height="104" rx="5" width="94" x="123" y="50" />
        <path d="M123 55q0-5 5-5h84q5 0 5 5v21H123Z" fill={C.red} />
        <text fill={C.cream} fontSize="14" style={sanSvgWord} x="170" y="69">{day ? `THÁNG ${date.getMonth() + 1}` : "CÒN"}</text>
        <text data-testid="san-calendar-day" fill={C.redDeep} fontSize="52" style={sanSvgWord} x="170" y="125">{day ? date.getDate() : daysLeft}</text>
        <text fill={C.ink} fontSize="14" style={sanSvgWord} x="170" y="145">{day ? `năm ${date.getFullYear()}` : "ngày"}</text>
        {/* The old page flips up to show today. */}
        <Box component="g" sx={{ transform: "scaleY(0)", transformBox: "view-box", transformOrigin: "170px 76px", ...sanOnce(pageUp, ".55s .1s ease-in both") }}>
          <rect fill={C.paper} height="78" rx="4" width="94" x="123" y="76" />
          <text fill={C.redDeep} fontSize="52" style={sanSvgWord} x="170" y="125">{day ? before : daysLeft + 1}</text>
        </Box>
        <g color={C.maroon}>
          <Leaf dir={1} hinge={94} />
          <Leaf dir={-1} hinge={244} />
        </g>
      </Box>
      <Couplet lines={["Chăm", "học"]} phone={phone} x={57} />
      <Couplet lines={["Vui", "xuân"]} phone={phone} x={279} />
    </Box>
  );
}
