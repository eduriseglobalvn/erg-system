import { keyframes } from "@mui/material/styles";

import { noelAuthSx } from "./erg-seasonal-noel-snow";

const sweep = keyframes`
  0% { transform: translateX(calc(-100% - 35vh)); animation-timing-function: cubic-bezier(0.4, 0, 0.7, 0.8); }
  28% { transform: translateX(-25%); }
  52% { transform: translateX(-25%); animation-timing-function: cubic-bezier(0.3, 0.4, 0.5, 1); }
  100% { transform: translateX(calc(50% + 35vh)); }
`;
// Under the middle of the sweep, while the bank covers everything.
const uncover = keyframes`0% { opacity: 1; } 40%, 100% { opacity: 0; }`;
const depart = keyframes`to { transform: translateX(110vw); }`;

const snow = { day: { shade: "#D5ECEE", snow: "#F4FDFD" }, evening: { shade: "#B7DADF", snow: "#DCEEF0" } } as const;
const soft = (color: string, edge: number) => `radial-gradient(closest-side, ${color} ${edge}%, ${color}00)`;

export const noelHandoverSx = {
  root: { inset: 0, overflow: "hidden", pointerEvents: "none", position: "fixed", zIndex: 2000 },
  backdrop: (time: keyof typeof snow) => ({ animation: `${uncover} 1.15s step-end forwards`, bgcolor: noelAuthSx.sky[time] }) as const,
  train: { animation: `${depart} 0.7s cubic-bezier(0.45, 0, 0.85, 0.7) forwards`, position: "fixed", zIndex: 1 },
  bank: { animation: `${sweep} 1.15s forwards`, height: "100%", left: 0, position: "absolute", top: 0, width: "200vw" },
  core: (time: keyof typeof snow) => ({ bgcolor: snow[time].snow, bottom: 0, left: "25vw", position: "absolute", right: "25vw", top: 0 }) as const,
  /** One lump of the bank's ragged edge; `back` is the shaded row behind. */
  lump: (time: keyof typeof snow, side: "left" | "right", index: number, back: boolean) => {
    const size = (back ? 40 : 32) + ((index * 7) % 5) * 3;
    return {
      background: back ? soft(snow[time].shade, 60) : soft(snow[time].snow, 62),
      borderRadius: "50%",
      height: `${size}vmin`,
      [side]: `calc(25vw - ${size * (back ? 0.78 : 0.6)}vmin)`,
      position: "absolute",
      top: `calc(${index * 17 + (back ? -8 : 0)}vh - ${size / 2}vmin)`,
      width: `${size}vmin`,
    } as const;
  },
} as const;
