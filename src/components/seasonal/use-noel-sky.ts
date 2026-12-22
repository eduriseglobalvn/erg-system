import { useCallback, useEffect, useRef } from "react";

import { prefersReducedMotion } from "@/lib/platform";
import { noelScene } from "@/themes/erg-seasonal-noel-scene";
import { SCENE_H, SCENE_W } from "./noel-scene-data";

type Bit = { x: number; y: number; vx: number; vy: number; life: number; color: string };
const MAX_BITS = 150;

/** Falling snow on one canvas plus confetti bursts. Confetti is capped so repeated clicks cannot pile up work; nothing runs for reduced motion. */
export function useNoelSky(flakeCount = 90) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bits = useRef<Bit[]>([]);
  const calm = useRef(prefersReducedMotion());

  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext("2d");
    if (!el || !g || calm.current) return;
    el.width = SCENE_W;
    el.height = SCENE_H;
    const flakes = Array.from({ length: flakeCount }, () => ({ x: Math.random() * SCENE_W, y: Math.random() * SCENE_H, r: 0.8 + Math.random() * 2.2, v: 0.25 + Math.random() * 0.7, p: Math.random() * 6 }));
    let raf = 0;
    const frame = () => {
      g.clearRect(0, 0, SCENE_W, SCENE_H);
      g.fillStyle = "rgba(255,255,255,.85)";
      for (const f of flakes) {
        f.y += f.v;
        f.p += 0.012;
        f.x += Math.sin(f.p) * 0.35;
        if (f.y > SCENE_H) { f.y = -4; f.x = Math.random() * SCENE_W; }
        g.beginPath();
        g.arc(f.x, f.y, f.r, 0, 7);
        g.fill();
      }
      bits.current = bits.current.filter((b) => b.life > 0);
      for (const b of bits.current) {
        b.vy += 0.22; b.x += b.vx; b.y += b.vy; b.life -= 0.014;
        g.globalAlpha = Math.max(b.life, 0);
        g.fillStyle = b.color;
        g.fillRect(b.x - 4, b.y - 3, 8, 6);
      }
      g.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    // Draws only while the banner is on screen.
    const seen = new IntersectionObserver((entries) => {
      cancelAnimationFrame(raf);
      if (entries[entries.length - 1].isIntersecting) frame();
    });
    seen.observe(el);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [flakeCount]);

  const burst = useCallback((x: number, y: number, count: number) => {
    if (calm.current || bits.current.length > MAX_BITS) return;
    for (let i = 0; i < count; i++) {
      bits.current.push({ x, y, vx: (Math.random() - 0.5) * 8, vy: -2 - Math.random() * 6, life: 1, color: noelScene.confetti[i % noelScene.confetti.length] });
    }
  }, []);

  return { canvas, burst };
}
