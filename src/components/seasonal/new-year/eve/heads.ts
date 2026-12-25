/* Sharp heads over the trails, the year made of sparks, and all of it mirrored in the water. */
import { at, clamp, Paint, skipped, TEXT_FALL, TEXT_IN } from "./show";
import { alive, behindText, clipSky, colourOf, dot, fadeOf, push, rising, rocketAt, strokeBuckets, type Ages, type Sky } from "./sparks";

/** Everything that must not smear: cores, rays, long willow tails, heads, glitter, the year. Returns the light cast. */
export function overlay(sky: Sky, t: number, ages?: Ages) {
  const x = sky.top;
  const { w, h } = sky.stage;
  let light = 0;
  let colour: number = Paint.Gold;
  let best = 0;
  const dim = behindText(t, ages);
  x.setTransform(sky.dpr, 0, 0, sky.dpr, 0, 0);
  x.globalCompositeOperation = "source-over";
  x.globalAlpha = 1;
  x.clearRect(0, 0, w, h);
  x.save();
  clipSky(x, sky);
  x.globalCompositeOperation = "lighter";
  x.lineCap = "round";
  for (const [b, age] of alive(sky, t, ages)) {
    const d = b.dim * dim;
    const env = Math.min(1, age / 0.3) * Math.max(0, 1 - age / (b.life * 0.9)) * b.weight;
    light += env;
    if (env > best) {
      best = env;
      colour = b.c;
    }
    if (env > 0.02) dot(x, b.c, b.x, b.y, b.R * 3, Math.min(0.14, env * 0.14) * d);
    if (age < 0.3 && b.kind !== "digit") dot(x, b.c, b.x, b.y, b.R * 1.1, 0.7 * Math.min(1, age / 0.06) * (1 - age / 0.3) * d);
    if (b.ray || b.tail) {
      // A radial stroke next to a curving tail reads as a kink: with a tail, the ray is only the first flash.
      const ray = b.tail ? b.ray * clamp(1.6 - age, 0, 1) : b.ray;
      b.parts.forEach((p, i) => {
        const u = age / (b.life * p.l);
        if (p.g || u >= 1 || skipped(i, sky.keep)) return;
        const head = at(b, p, age);
        const col = colourOf(b, p, u, age);
        const alpha = fadeOf(u);
        if (ray) {
          const e = (1 - Math.exp(-b.k * age)) * b.R * ray * 1.4;
          push(col, alpha * 0.75, [head[0] - p.dx * e, head[1] - p.dy * e], head);
        }
        if (b.tail) {
          let from = head;
          for (let j = 1; j <= 5; j++) {
            const to = at(b, p, Math.max(0, age - (b.tail * j) / 5));
            push(col, alpha * (1 - (j - 1) / 5), from, to);
            from = to;
          }
        }
      });
      strokeBuckets(x, b.size * 0.8, 0.6 * d);
    }
    b.parts.forEach((p, i) => {
      const u = age / (b.life * p.l);
      if (u >= 1 || skipped(i, sky.keep)) return;
      const q = at(b, p, age);
      let alpha = fadeOf(u) * d;
      // slow glitter that crackles late
      if (p.g) {
        if (age > 0.5 && Math.sin(age * 19 + p.ph * 5) > 0.55) dot(x, u < 0.6 ? Paint.White : p.c, q[0], q[1], b.size * 4.6, alpha);
        return;
      }
      if (u > 0.5) alpha *= 0.65 + 0.35 * Math.sin(age * 26 + p.ph);
      dot(x, colourOf(b, p, u, age), q[0], q[1], b.size * (4.6 - 2 * u), alpha * 0.85);
    });
  }
  if (!ages) {
    for (const ro of rising(sky, t)) {
      const [px, py] = rocketAt(ro, t - ro.t);
      dot(x, Paint.White, px, py, 12, 1);
    }
    light += year(sky, t) * 0.5;
  }
  x.restore();
  x.globalAlpha = 1;
  return { light, colour };
}

/** The year, made of sparks. Returns its glow. */
function year({ top: x, show, stage, words }: Sky, t: number) {
  const ta = t - TEXT_IN;
  if (ta <= 0 || t >= TEXT_FALL + 1.6) return 0;
  const fall = Math.max(0, t - TEXT_FALL);
  const cy = stage.textY;
  const glow = clamp((ta - 0.5) / 0.5, 0, 1) * clamp(1 - fall / 0.4, 0, 1);
  if (glow > 0) {
    x.globalAlpha = glow * 0.13;
    x.drawImage(words.canvas, stage.w / 2 - words.w / 2, cy - words.h / 2);
  }
  const size = words.step * (stage.phone ? 2.35 : 2.3);
  for (const s of show.sparks) {
    const w = clamp((ta - s.d) / 0.75, 0, 1);
    const k = 1 - Math.pow(1 - w, 3);
    const px = stage.w / 2 + s.sx + (s.x - s.sx) * k + s.vx * fall;
    const py = cy + s.sy + (s.y - s.sy) * k + s.vy * fall + 55 * fall * fall;
    const alpha = clamp(ta / 0.2, 0, 1) * clamp(1 - fall / (0.9 + s.d * 2), 0, 1) * (0.74 + 0.26 * Math.sin(t * 14 + s.ph));
    const colour = w < 0.7 || Math.sin(s.ph * 9) > 0.7 ? Paint.White : fall > 0.4 ? Paint.Ember : fall > 0.05 ? Paint.Amber : Paint.Gold;
    if (alpha > 0) dot(x, colour, px, py, size * s.z * (1 - fall * 0.35), alpha);
  }
  return glow;
}

/** A mirrored, squashed copy in the water, broken into wavering strips. */
export function reflect({ water: x, trails, top, stage, dpr }: Sky, t: number) {
  const { width: rw, height: rh } = x.canvas;
  x.globalCompositeOperation = "source-over";
  x.globalAlpha = 1;
  x.clearRect(0, 0, rw, rh);
  x.globalCompositeOperation = "lighter";
  const bottom = stage.sky + 40;
  for (let y = 3; y < rh * 2; y += 6) {
    const sy = bottom - y / 0.36;
    if (sy < 0) break;
    const off = Math.sin(y * 0.23 + t * 3) * (1.5 + y * 0.05);
    const sh = Math.max(1, (3 / 0.36) * dpr);
    x.globalAlpha = 1 - y / (rh * 3);
    x.drawImage(trails.canvas, 0, sy * dpr, trails.canvas.width, sh, off / 2, y / 2, rw, 2.2);
    x.drawImage(top.canvas, 0, sy * dpr, top.canvas.width, sh, off / 2, y / 2, rw, 2.2);
  }
  x.globalAlpha = 0.6;
  x.drawImage(x.canvas, 0, 0);
}
