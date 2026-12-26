/* Staff home: the porch. Yard, cat and gate; the wish button sends a red card to the gate first. */
import { useRef } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { keyframes } from "@mui/material/styles";
import Typography from "@mui/material/Typography";

import { sanArt as C, sanStaff, sanStill, sanTitleSx } from "@/themes/erg-seasonal-new-year-san";

import { GreetingLine } from "../shared/greeting-line";
import { createStage, useOnScreen } from "../shared/motion";
import type { StaffBannerProps } from "../types";
import { useWish } from "../shared/use-wish";
import { Img, TitleFont } from "./art";
import { Gate } from "./staff-gate";

const sun = keyframes`0%{opacity:0;transform:translateX(0)}25%{opacity:.4}75%{opacity:.35}100%{opacity:0;transform:translateX(1650px)}`;
const wag = keyframes`0%,22%,100%{transform:rotate(0)}5%{transform:rotate(22deg)}10%{transform:rotate(-14deg)}15%{transform:rotate(14deg)}`;
const drift = keyframes`0%{opacity:0;transform:translate(0,0) rotate(0)}6%{opacity:1}36%{opacity:1}45%,100%{opacity:0;transform:translate(-46px,150px) rotate(240deg)}`;

export default function StaffBanner(props: StaffBannerProps) {
  const { time, phone, phase, greeting, onWish } = props;
  const eve = time === "evening";
  const look = sanStaff(eve, phone);
  const box = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const send = useWish(onWish);
  const playState = useOnScreen(box) ? "running" : "paused";

  const wish = (button: HTMLElement) => send(1050, () => {
    const fly = card.current!;
    const stage = createStage();
    const B = box.current!.getBoundingClientRect();
    const b = button.getBoundingClientRect();
    const g = box.current!.querySelector("[data-gate]")!.getBoundingClientRect();
    Object.assign(fly.style, { display: "block", left: `${b.left - B.left + b.width / 2 - 13}px`, top: `${b.top - B.top + 4}px` });
    const dx = g.left + g.width / 2 - (b.left + b.width / 2);
    const dy = g.top + g.height * 0.08 - b.top - 4;
    const rest = (turn: number) => `translate(${dx}px,${dy}px) rotate(${turn}deg) scale(1)`;
    stage.run(fly, [
      { transform: "translate(0,0) rotate(0deg) scale(.6)" },
      { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 46}px) rotate(200deg) scale(1.15)`, offset: 0.4 },
      { transform: rest(378), offset: 0.72 },
      { transform: rest(348), offset: 0.86 },
      { transform: rest(360) },
    ], { duration: 1000, easing: "ease-in-out", fill: "forwards" });
    return () => {
      stage.finish();
      fly.style.display = "none";
    };
  });

  return (
    <Box data-testid="new-year-staff" data-time={time} ref={box} sx={look.root}>
      <TitleFont />
      <Box aria-hidden component="svg" focusable="false" preserveAspectRatio="xMidYMax slice" sx={{ display: "block", height: "100%", left: 0, position: "absolute", top: 0, width: "100%" }} viewBox="0 0 1200 200">
        <Img height={200} name={eve ? "staff-eve" : "staff"} width={1200} />
        <Box component="g" sx={look.dim}>
          <Img height={24} name="cat" width={42} x={518.4} y={160.8} />
        </Box>
        <g transform="translate(540 180) scale(.6)">
          <Box component="path" d="M20 -3C36 -1 40 -14 31 -22" fill="none" stroke={C.tail} strokeLinecap="round" strokeWidth="7" sx={{ animation: `${wag} 6s .6s ease-in-out infinite`, animationPlayState: playState, transformBox: "view-box", transformOrigin: "20px -3px", [sanStill]: { animation: "none" } }} />
        </g>
        <Box component="polygon" fill={C.sun} opacity="0" points="-260,0 -90,0 -200,200 -370,200" sx={{ animation: `${sun} 2s .3s ease-in-out both`, [sanStill]: { animation: "none" } }} />
      </Box>
      <Box data-gate sx={{ ...look.gate, display: "block" }}>
        <Gate date={props.date} daysLeft={props.daysLeft} dim={look.dim} phase={phase} phone={phone} sx={{ display: "block", height: "100%", width: "100%" }} time={time} />
      </Box>
      <Box aria-hidden sx={{ ...look.drift, animation: `${drift} 7s 2.4s linear infinite`, animationPlayState: playState, [sanStill]: { animation: "none" } }} />
      <Box sx={look.copy}>
        <GreetingLine component="h2" font="ny-title-san" sx={[sanTitleSx, look.greeting]} text={greeting} />
        {phone ? null : (
          <Typography component="p" sx={look.sub}>
            {phase === "day" ? "Chúc thầy cô một năm mới mạnh khỏe, nhiều niềm vui." : "Mai đã nở trước hiên. Thầy cô gửi lời chúc đến mọi người nhé."}
          </Typography>
        )}
        {onWish ? <Button onClick={(event) => wish(event.currentTarget)} sx={look.wish} variant="outlined">Gửi lời chúc</Button> : null}
      </Box>
      <Box aria-hidden ref={card} sx={{ ...look.fly, display: "none" }} />
    </Box>
  );
}
