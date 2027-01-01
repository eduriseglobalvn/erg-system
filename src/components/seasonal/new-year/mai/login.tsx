/* Sign-in: two old branches around the form on a red lacquer wall; a bud opens beside the field in use. */
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";
import Typography from "@mui/material/Typography";

import { MAI_CELL, maiLogin, maiUrl } from "@/themes/erg-seasonal-new-year-mai";

import { GreetingLine } from "../shared/greeting-line";
import type { LoginProps } from "../types";
import { Layer, LOGIN, once, open, Sprite, TitleFont, type Spot, useDecoded } from "./art";

const inLeft = keyframes`0%{opacity:0;transform:translate(-22%,-8%) scale(.82) rotate(-6deg)}35%{opacity:1}`;
const inRight = keyframes`0%{opacity:0;transform:translate(22%,4%) scale(.82) rotate(6deg)}35%{opacity:1}`;
const fall = keyframes`0%{opacity:0;transform:translate(-50%,-900%) rotate(160deg)}20%{opacity:1}`;

/** 0: the e-mail field is (or was) in use, 1: the password field. */
function useOpened(enabled: boolean) {
  const [opened, setOpened] = useState([false, false]);
  useEffect(() => {
    if (!enabled) return;
    const look = (event: FocusEvent) => {
      const type = (event.target as HTMLInputElement).type;
      if (type === "password") setOpened((o) => [o[0]!, true]);
      else if (type === "text" || type === "email") setOpened((o) => [true, o[1]!]);
    };
    document.addEventListener("focusin", look);
    return () => document.removeEventListener("focusin", look);
  }, [enabled]);
  return opened;
}

/** Where the form's card sits, so petals can rest on its top edge. */
function useCardEdge(scene: RefObject<HTMLDivElement | null>) {
  const [edge, setEdge] = useState<{ left: number; top: number; width: number }>();
  useLayoutEffect(() => {
    const main = scene.current?.closest("main");
    const card = main?.querySelector("section");
    if (!main || !card || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => setEdge({ left: card.offsetLeft, top: card.offsetTop, width: card.offsetWidth }));
    watch.observe(main);
    watch.observe(card);
    return () => watch.disconnect();
  }, [scene]);
  return edge;
}

const blooms = (flowers: Spot[], d: number, delay: number) =>
  flowers.map(([x, y, pose, rot], i) => <Sprite cell={pose} d={d} key={i} rot={rot} sx={once(`${open} .6s ${(delay + i * 0.14).toFixed(2)}s cubic-bezier(.2,.9,.3,1.25) backwards`)} x={x} y={y} />);

const nearBud = ([x, y, pose, rot]: Spot, d: number, shown: boolean) =>
  shown ? <Sprite cell={pose} d={d * 0.85} data-flower="open" rot={rot} sx={once(`${open} .6s cubic-bezier(.2,.9,.3,1.25)`)} x={x} y={y} /> : <Sprite cell={MAI_CELL.bigBud} d={d * 0.66} data-flower="bud" rot={rot} x={x} y={y} />;

export default function Login({ greeting, line, phone, phase, time, signIn }: LoginProps) {
  const eve = time === "evening";
  const look = maiLogin(eve, phone);
  const opened = useOpened(signIn);
  const scene = useRef<HTMLDivElement>(null);
  const edge = useCardEdge(scene);
  const decoded = useDecoded(maiUrl("sprites"), ...(phone ? [maiUrl("login-ph")] : [maiUrl("login-left"), maiUrl("login-right")]));
  return (
    <Box data-testid="new-year-scene" data-time={time} ref={scene} sx={look.root}>
      <TitleFont />
      {!decoded ? null : phone ? (
        <Box aria-hidden sx={look.full}>
          <Box component={Layer} src={maiUrl("login-ph")} sx={{ ...look.full, height: "100%", width: "100%" }} />
          {blooms(LOGIN.phone.flowers, LOGIN.phone.d, 0.7)}
          {signIn ? LOGIN.phone.buds.map((bud, i) => <Box component="span" key={i}>{nearBud(bud, LOGIN.phone.d, opened[i]!)}</Box>) : null}
        </Box>
      ) : (
        (["left", "right"] as const).map((side, i) => (
          <Box aria-hidden key={side} sx={{ ...look[side], ...once(`${i ? inRight : inLeft} 1.1s ${i * 0.15}s cubic-bezier(.2,.8,.3,1) backwards`), transformOrigin: i ? "100% 40%" : "0 0" }}>
            <Box component={Layer} src={maiUrl(`login-${side}`)} sx={{ ...look.full, height: "100%", width: "100%" }} />
            {blooms(LOGIN[side].flowers, LOGIN[side].d, 0.6)}
            {signIn ? nearBud(LOGIN[side].bud, LOGIN[side].d, opened[i]!) : null}
          </Box>
        ))
      )}
      {phone ? null : LOGIN.petals.map(([x, y], i) => <Sprite cell={MAI_CELL.petal + (i % 3)} d={0.017} key={x} rot={i * 2.3} sx={{ position: "absolute", ...once(`${fall} 1s ${(1.2 + i * 0.07).toFixed(2)}s cubic-bezier(.4,.1,.6,1) backwards`) }} x={x!} y={y!} />)}
      {decoded && edge ? (
        <Box aria-hidden data-card-petals sx={{ ...edge, height: 0, position: "absolute", zIndex: 1 }}>
          {[0.04, 0.1, 0.17, 0.24, 0.72, 0.8, 0.89, 0.95].map((u, i) => (
            <Sprite cell={MAI_CELL.petal + (i % 3)} d={((phone ? 12 : 17) + (i % 3) * 3) / 420} key={u} rot={i * 2.3} sx={once(`${fall} 1s ${(1.1 + i * 0.07).toFixed(2)}s cubic-bezier(.4,.1,.6,1) backwards`)} x={u} y={0} />
          ))}
        </Box>
      ) : null}
      <Box sx={look.hello}>
        <GreetingLine font="ny-title-mai" sx={look.greeting} text={greeting} />
        {phone ? null : <Typography component="p" sx={look.sub}>{line ?? (phase === "day" ? "Chúc một năm mạnh khỏe, dạy tốt, học tốt." : "Mai đã ra nụ, Tết sắp tới.")}</Typography>}
      </Box>
    </Box>
  );
}
