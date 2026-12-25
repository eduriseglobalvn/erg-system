// Snow, ash, rain or glowing dots over both seas: one draw call, moved by hand a frame at a time.
import { BufferAttribute, BufferGeometry, CanvasTexture, LineBasicMaterial, LineSegments, Points, PointsMaterial } from "three";

import type { SeaWeather } from "@/features/games/sea/engine/sea-levels";

const HIGH = 7;
/** `fall` and `drift` in squares a second. */
const KINDS = {
  snow: { count: 240, fall: 0.9, drift: 0.5, size: 0.17, color: "hsl(200, 60%, 97%)" },
  ash: { count: 170, fall: -0.75, drift: 0.55, size: 0.13, color: "hsl(24, 100%, 60%)" },
  stars: { count: 90, fall: 0, drift: 0.28, size: 0.15, color: "hsl(54, 100%, 76%)" },
  rain: { count: 230, fall: 15, drift: -2.4, size: 0, color: "hsl(204, 60%, 82%)" },
} as const;

function dot(): CanvasTexture {
  const picture = document.createElement("canvas");
  picture.width = picture.height = 32;
  const context = picture.getContext("2d")!;
  const glow = context.createRadialGradient(16, 16, 0, 16, 16, 16);
  glow.addColorStop(0, "white");
  glow.addColorStop(0.4, "rgba(255, 255, 255, .85)");
  glow.addColorStop(1, "transparent");
  context.fillStyle = glow;
  context.fillRect(0, 0, 32, 32);
  return new CanvasTexture(picture);
}

/** Null for a level without weather in the air. `wide` and `deep`: how far the seas reach from the middle. */
export function weather(kind: SeaWeather, wide: number, deep: number) {
  if (kind === "none" || kind === "mist") return null;
  const { count, fall, drift, size, color } = KINDS[kind];
  const rain = kind === "rain";
  const spots = Array.from({ length: count }, () => ({ x: (Math.random() * 2 - 1) * wide, y: Math.random() * (fall === 0 ? 1.6 : HIGH), z: (Math.random() * 2 - 1) * deep, phase: Math.random() * 6.3 }));
  const ends = rain ? 2 : 1;
  const geometry = new BufferGeometry();
  const position = new BufferAttribute(new Float32Array(count * ends * 3), 3);
  geometry.setAttribute("position", position);
  const map = rain ? null : dot();
  const look = rain ? new LineBasicMaterial({ color, transparent: true, opacity: 0.42, depthWrite: false }) : new PointsMaterial({ color, map, size, transparent: true, depthWrite: false });
  const mesh = rain ? new LineSegments(geometry, look) : new Points(geometry, look);
  mesh.frustumCulled = false;
  let last = 0;
  const move = (time: number) => {
    const step = Math.min(0.1, last ? time - last : 0);
    last = time;
    spots.forEach((spot, index) => {
      spot.y = (((spot.y - fall * step) % HIGH) + HIGH) % HIGH;
      spot.x += (rain ? drift : Math.sin(time * 0.7 + spot.phase) * drift) * step;
      if (spot.x < -wide) spot.x += wide * 2;
      const lift = fall === 0 ? 0.25 + Math.sin(time * 0.9 + spot.phase) * 0.2 : 0;
      position.setXYZ(index * ends, spot.x, spot.y + lift, spot.z);
      if (rain) position.setXYZ(index * 2 + 1, spot.x - drift * 0.034, spot.y + 0.5, spot.z);
    });
    position.needsUpdate = true;
  };
  move(0);
  return {
    mesh,
    move,
    free: () => {
      geometry.dispose();
      look.dispose();
      map?.dispose();
    },
  };
}
