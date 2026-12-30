/* Staff home: the same old tree from the other side; the wish button sends a gust of petals first. */
import { useRef } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { keyframes } from "@mui/material/styles";
import Typography from "@mui/material/Typography";

import { MAI_CELL, maiHalo, maiSprite, maiStaff, maiStill, maiUrl } from "@/themes/erg-seasonal-new-year-mai";

import { GreetingLine } from "../shared/greeting-line";
import { createStage, useOnScreen } from "../shared/motion";
import type { StaffBannerProps } from "../types";
import { useWish } from "../shared/use-wish";
import { Layer, once, open, Sprite, STAFF, TitleFont, useDecoded } from "./art";

const reach = keyframes`0%{opacity:0;transform:translateX(34%) scale(.72)}30%{opacity:1}`;
const sway = keyframes`0%,40%,100%{transform:translate(-50%,-50%) rotate(0)}10%{transform:translate(-50%,-50%) rotate(7deg)}22%{transform:translate(-50%,-50%) rotate(-5deg)}32%{transform:translate(-50%,-50%) rotate(2deg)}`;
const drift = keyframes`0%{opacity:0;transform:none}4%{opacity:1}30%{opacity:1;transform:translate(-64px,112px) rotate(300deg)}36%,100%{opacity:0;transform:translate(-74px,128px) rotate(340deg)}`;

export default function StaffBanner({ time, phone, phase, greeting, line, onWish }: StaffBannerProps) {
  const eve = time === "evening";
  const look = maiStaff(eve, phone);
  const layout = phone ? STAFF.phone : STAFF.desktop;
  const box = useRef<HTMLDivElement>(null);
  const send = useWish(onWish);
  const picture = maiUrl(`staff-${eve ? "eve" : "day"}${phone ? "-ph" : ""}`);
  const decoded = useDecoded(picture, maiUrl("sprites"));
  const playState = useOnScreen(box) ? "running" : "paused";

  const wish = (button: HTMLElement) => send(1050, () => {
    if (!decoded) return null;
    const stage = createStage();
    const host = box.current!;
    const B = host.getBoundingClientRect();
    const b = button.getBoundingClientRect();
    const tree = host.querySelector("[data-tree]")!;
    stage.run(tree, [0, -7, 4, -2, 0].map((x) => ({ transform: `translateY(-50%) translateX(${x}px)` })), { duration: 850, easing: "ease-in-out" });
    host.querySelectorAll<HTMLElement>("[data-gust]").forEach((petal, i) => {
      const dx = b.left + b.width * 0.7 - B.left - petal.offsetLeft;
      const dy = b.top + b.height / 2 - B.top - petal.offsetTop;
      stage.run(petal, [
        { opacity: 0, transform: "none" },
        { opacity: 1, transform: `translate(${dx * 0.25}px,${dy * 0.1 - 26}px) rotate(150deg)`, offset: 0.25 },
        { opacity: 1, transform: `translate(${dx * 0.75}px,${dy * 0.8 + 8}px) rotate(330deg)`, offset: 0.75 },
        { opacity: 0, transform: `translate(${dx}px,${dy}px) rotate(420deg) scale(.7)` },
      ], { delay: (i % 5) * 35, duration: 800, easing: "cubic-bezier(.4,.1,.6,1)", fill: "both" });
    });
    return stage.finish;
  });

  return (
    <Box data-testid="new-year-staff" data-time={time} ref={box} sx={look.root}>
      <TitleFont />
      {/* the outer box holds the place; the gust moves it, the entrance moves the picture inside */}
      {decoded ? <Box aria-hidden data-tree sx={look.art}>
        <Box sx={{ height: "100%", ...once(`${reach} .9s cubic-bezier(.2,.8,.3,1) backwards`), transformOrigin: "100% 30%" }}>
          <Box component={Layer} src={picture} sx={{ height: "100%", width: "100%" }} />
        </Box>
        {layout.at.map(([x, y, pose, rot], i) => (
          <Box component="span" key={i}>
            <Box component="span" sx={{ aspectRatio: "1", background: maiHalo, left: `${x * 100}%`, position: "absolute", top: `${y * 100}%`, transform: "translate(-50%,-50%)", width: `${layout.d * 160}%` }} />
            <Sprite
              cell={pose}
              d={layout.d * 1.1}
              rot={rot}
              sx={i === 0
                ? { ...once(`${open} .6s 1.2s backwards, ${sway} 7s 3s ease-in-out infinite`), animationPlayState: playState }
                : once(`${open} .6s ${(0.4 + (1 - x) * 2).toFixed(2)}s backwards`)}
              x={x}
              y={y}
            />
          </Box>
        ))}
        {[[0.6, 0.3, 3.2], [0.88, 0.2, 7.6]].map(([x, y, delay]) => (
          <Sprite cell={MAI_CELL.petal + 1} d={phone ? 0.03 : 0.013} key={x} sx={{ animation: `${drift} 9s ${delay}s linear infinite backwards`, animationPlayState: playState, [maiStill]: { display: "none" } }} x={x!} y={y!} />
        ))}
      </Box> : null}
      {Array.from({ length: 14 }, (_, i) => (
        <Box aria-hidden component="span" data-gust key={i} sx={{ ...maiSprite(MAI_CELL.petal + (i % 3)), left: `${58 + ((i * 17) % 38)}%`, opacity: 0, top: 16 + ((i * 41) % 110), width: 9 + ((i * 7) % 12), zIndex: 1 }} />
      ))}
      <Box sx={look.copy}>
        <GreetingLine component="h2" font="ny-title-mai" sx={look.greeting} text={greeting} />
        {line ? <Typography component="p" sx={look.sub}>{line}</Typography> : phone || phase !== "day" ? null : <Typography component="p" sx={look.sub}>Chúc thầy cô một năm mới mạnh khỏe, nhiều niềm vui.</Typography>}
        {onWish ? <Button className="erg-on-art" onClick={(event) => wish(event.currentTarget)} sx={look.wish} variant="outlined">Gửi lời chúc</Button> : null}
      </Box>
    </Box>
  );
}
