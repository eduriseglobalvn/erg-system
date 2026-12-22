import { useEffect, useRef, useState, type MouseEvent } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import type { NoelPhase } from "@/domain/seasonal/noel-season";
import { noel } from "@/themes/erg-seasonal-noel";
import { noelScene, noelSceneSx as s } from "@/themes/erg-seasonal-noel-scene";
import { BULBS, DAYS, ORNAMENT_SPOTS, SCENE_W, TALKERS, TREE, WISH, WISH_AT, pctX, pctY } from "./noel-scene-data";
import { useNoelSky } from "./use-noel-sky";

type Say = { text: string; x: number; y: number; id: number };
const ORNAMENT_GAP_MS = 250;

/** Seconds left until 25/12 of this year (0 once it has passed). */
function secondsToNoel(now: Date) {
  return Math.max(0, Math.floor((new Date(now.getFullYear(), 11, 25).getTime() - now.getTime()) / 1000));
}

function useCountdown(active: boolean) {
  const [left, setLeft] = useState(() => secondsToNoel(new Date()));
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setLeft(secondsToNoel(new Date())), 30000);
    return () => clearInterval(id);
  }, [active]);
  return left;
}

/** Last window that may be opened: today's date in December, clamped to the calendar; the 25th and 26th open all. */
function openUntil(phase: NoelPhase, now: Date) {
  if (phase === "day") return 25;
  return Math.min(24, Math.max(22, now.getMonth() === 11 ? now.getDate() : 22));
}

function Hotspot({ x, y, w, h, label, onClick, sx, children }: { x: number; y: number; w: number; h: number; label: string; onClick: (e: MouseEvent<HTMLElement>) => void; sx?: object; children?: React.ReactNode }) {
  return (
    <Box aria-label={label} component="button" onClick={onClick} sx={{ ...s.hotspot, height: pctY(h), left: pctX(x), top: pctY(y), width: pctX(w), ...sx }} type="button">
      {children}
    </Box>
  );
}

/** Interactive winter-sunset scene for the admin home: advent tags, a tree to decorate, characters that talk. Every action is capped, so spamming is harmless. */
export function NoelScene({ phase, note }: { phase: NoelPhase; note?: string }) {
  const { canvas, burst } = useNoelSky();
  const [say, setSay] = useState<Say | null>(null);
  const [opened, setOpened] = useState<number[]>([]);
  const [shaking, setShaking] = useState<number | null>(null);
  const [ornaments, setOrnaments] = useState(0);
  const lastOrnament = useRef(0);
  const left = useCountdown(phase === "countdown");
  const lastOpen = openUntil(phase, new Date());

  useEffect(() => {
    if (!say) return;
    const id = setTimeout(() => setSay(null), 2600);
    return () => clearTimeout(id);
  }, [say]);

  const speak = (text: string, x: number, y: number) => setSay((prev) => ({ text, id: (prev?.id ?? 0) + 1, x: Math.min(Math.max(x, 160), SCENE_W - 160), y }));

  const onTag = (day: number) => {
    if (day > lastOpen) {
      speak(`Ô này mở được ngày ${day}/12.`, WISH_AT.x, WISH_AT.y);
      setShaking(day);
      return;
    }
    if (!opened.includes(day)) {
      setOpened((list) => [...list, day]);
      burst(WISH_AT.x, 240, 40);
    }
    speak(WISH, WISH_AT.x, WISH_AT.y);
  };

  const onTree = (e: MouseEvent<HTMLElement>) => {
    const at = e.timeStamp;
    if (at - lastOrnament.current < ORNAMENT_GAP_MS) return;
    lastOrnament.current = at;
    if (ornaments >= ORNAMENT_SPOTS.length) return speak("Cây đã đầy rồi, đẹp quá!", TREE.topX, TREE.topY);
    setOrnaments(ornaments + 1);
    if (ornaments + 1 === ORNAMENT_SPOTS.length) {
      burst(TREE.topX, TREE.topY + 30, 80);
      speak("Cây thông hoàn thành!", TREE.topX, TREE.topY);
    }
  };

  return (
    <Box component="section" data-testid="noel-scene" sx={s.root}>
      <link href={noel.scriptHref} precedence="default" rel="stylesheet" />
      <Box sx={s.stage}>
        <Box alt="Hoàng hôn mùa đông: trường học, các bạn nhỏ và cây thông Noel" component="img" src={noel.scene} sx={s.art} />
        <Box aria-hidden component="canvas" ref={canvas} sx={s.canvas} />
        {BULBS.map(([x, y], i) => <Box aria-hidden key={x} sx={{ ...s.bulb, animationDelay: `-${i * 0.4}s`, left: pctX(x), top: pctY(y) }} />)}
        <Hotspot h={TREE.h} label="Treo quả châu lên cây thông" onClick={onTree} w={TREE.w} x={TREE.x} y={TREE.y} />
        {ORNAMENT_SPOTS.slice(0, ornaments).map(([x, y], i) => <Box aria-hidden data-testid="noel-ornament" key={x} sx={{ ...s.ornament, bgcolor: noelScene.ornaments[i % noelScene.ornaments.length], left: pctX(x), top: pctY(y) }} />)}
        {TALKERS.map((t) => (
          <Hotspot h={t.h} key={t.name} label={t.name} onClick={() => { speak(t.line, t.x + t.w / 2, t.y - 4); if (t.burst) burst(t.x + t.w / 2, t.y + t.h / 2, 28); }} w={t.w} x={t.x} y={t.y} />
        ))}
        {say ? <Box key={say.id} role="status" sx={{ ...s.bubble, left: pctX(say.x), top: pctY(say.y) }}>{say.text}</Box> : null}
      </Box>
      <Box sx={s.words}>
        <Typography component="h2" sx={s.title}>{phase === "day" ? "Giáng sinh an lành!" : "Noel vui nhé, thầy cô!"}</Typography>
        <Typography sx={s.lead}>{note ?? "Mở từng ô quà theo ngày, chạm cây thông để treo châu."}</Typography>
        <Box sx={s.tags}>
          {DAYS.map((day) => (
            <Box
              aria-label={`Ô quà ngày ${day} tháng 12`}
              component="button"
              key={day}
              onAnimationEnd={shaking === day ? () => setShaking(null) : undefined}
              onClick={() => onTag(day)}
              sx={{ ...s.tag, ...(day === lastOpen && !opened.includes(day) ? s.tagToday : {}), ...(opened.includes(day) ? s.tagOpen : {}), ...(shaking === day ? s.tagShake : {}) }}
              type="button"
            >
              {day}
            </Box>
          ))}
        </Box>
        {phase === "countdown" ? (
          <Box role="timer" sx={s.leftDays}>Còn <b>{Math.floor(left / 86400)} ngày {Math.floor((left % 86400) / 3600)} giờ</b> nữa là Noel</Box>
        ) : null}
      </Box>
    </Box>
  );
}
