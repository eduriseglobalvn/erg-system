/* The still picture: the night river on a canvas, and the boat with its ten lanterns as SVG. */
import { eveInk } from "@/themes/erg-seasonal-new-year-eve";

import type { EveArt } from "./art";
import { clamp, rng } from "./show";
import type { Stage } from "./stage";

/** The windows and lamps of the picture, cut out once so they stay warm under the night wash. */
const lit = new WeakMap<HTMLImageElement, HTMLCanvasElement>();

function litWindows(img: HTMLImageElement) {
  let canvas = lit.get(img);
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = 420;
    const x = canvas.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(img, 0, 0);
    const data = x.getImageData(0, 0, canvas.width, canvas.height);
    const a = data.data;
    for (let i = 0; i < a.length; i += 4) a[i + 3] = a[i]! > 215 && a[i + 1]! > 165 && a[i + 2]! < 165 ? 255 : 0;
    x.putImageData(data, 0, 0);
    lit.set(img, canvas);
  }
  return canvas;
}

/** Without the picture this is the plain night sky. `x` draws in CSS pixels. */
export function paintSky(x: CanvasRenderingContext2D, g: Stage, art: EveArt | null) {
  const { w, h } = g;
  const top = art ? Math.max(g.py, 0) : h;
  let fill = x.createLinearGradient(0, 0, 0, top + 1);
  eveInk.sky.forEach(([at, colour]) => fill.addColorStop(at, colour));
  x.fillStyle = fill;
  x.fillRect(0, 0, w, top + 1);
  const pw = art ? art.bg.width * g.s : 0;
  if (art) x.drawImage(art.bg, g.px, g.py, pw, art.bg.height * g.s);
  // one continuous wash over sky and picture together, so there is no seam
  fill = x.createLinearGradient(0, 0, 0, h);
  [0, g.sky * 0.5, g.sky, g.quay, h].forEach((y, i) => fill.addColorStop(clamp(y / h, 0, 1), eveInk.wash[i]!));
  x.fillStyle = fill;
  x.fillRect(0, 0, w, h);
  if (art) {
    x.globalAlpha = 0.68;
    x.drawImage(litWindows(art.bg), g.px, g.py, pw, 420 * g.s);
  }
  x.fillStyle = eveInk.star;
  const r = rng(7);
  for (let i = 0; i < (g.phone ? 40 : 90); i++) {
    x.globalAlpha = 0.15 + r() * 0.5;
    x.beginPath();
    x.arc(r() * w, r() * g.sky * 0.8, 0.5 + r() * 0.8, 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
}

const TOP = -150;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const lampX = (i: number) => 88 + ((i + 0.5) / 10) * 752;
const lampY = (u: number) => -112 + Math.sin(Math.PI * u) * 46;

/** Boat units: 920x230, waterline 196. Without the pictures only the lanterns hang, still counting. */
export function boatMarkup(art: EveArt | null) {
  const c = eveInk;
  const hull = art
    ? `<image href="${art.boat}" width="920" height="230"/>` +
      [270, 348, 426, 504, 582, 660]
        .map((x, i) => `<ellipse cx="${x + 6}" cy="${i % 2 ? 129 : 127}" rx="40" ry="7" fill="${c.potShadow}" opacity=".34"/><image href="${art.pots[i]}" x="${x - 64}" y="${(i % 2 ? 129 : 127) - 147}" width="128" height="150"/>`)
        .join("")
    : "";
  const slats = range(16).map((i) => `<rect x="-40" y="${i * 13}" width="1000" height="${Math.max(3, 10 - i * 0.6)}" fill="${c.mask}"/>`).join("");
  const streaks = range(10)
    .map((i) => `<g class="lamp" data-i="${i}"><g class="streak">${range(7).map((j) => `<rect x="${lampX(i) - 22 + j * 2 + (j % 2 ? 7 : -7)}" y="${212 + j * 16}" width="${44 - j * 4}" height="5" rx="2" fill="${c.lampStreak}" opacity="${0.8 - j * 0.09}"/>`).join("")}</g></g>`)
    .join("");
  const cord = `M88 ${lampY(0)}${range(30).map((i) => `L${88 + ((i + 1) / 30) * 752} ${lampY((i + 1) / 30)}`).join("")}`;
  const lamps = range(10)
    .map(
      (i) =>
        `<g class="lamp" data-i="${i}" transform="translate(${lampX(i)} ${lampY((i + 0.5) / 10)})"><g class="sway" style="animation-delay:${-i * 0.37}s">` +
        `<circle class="halo" cy="36" r="78" fill="url(#eve-halo)"/><path d="M0 0V12" stroke="${c.cord}" stroke-width="3"/>` +
        `<ellipse class="body" cy="36" rx="23" ry="25" stroke="${c.lampEdge}" stroke-width="2.5"/><path class="rib" d="M0 11V61M-12 15Q-20 36-12 57M12 15Q20 36 12 57" fill="none" stroke-width="2.5"/>` +
        `<path d="M-11 11H11M-11 61H11" stroke="${c.band}" stroke-width="6"/><path d="M0 63V76" stroke="${c.tassel}" stroke-width="4"/></g></g>`,
    )
    .join("");
  const foam = range(9).map((i) => `<rect x="${90 + (730 * ((i * 37) % 90)) / 100}" y="${193 + (i % 4) * 7}" width="${730 * (0.08 + (i % 3) * 0.05)}" height="3" rx="1.5" fill="${c.foam}" opacity="${0.8 - (i % 4) * 0.15}"/>`).join("");
  return (
    `<defs><radialGradient id="eve-halo"><stop offset="0" stop-color="${c.lampGlow[0]}" stop-opacity=".9"/><stop offset=".35" stop-color="${c.lampGlow[1]}" stop-opacity=".35"/><stop offset="1" stop-color="${c.lampGlow[2]}" stop-opacity="0"/></radialGradient></defs>` +
    `<mask id="eve-slats" maskUnits="userSpaceOnUse" x="-60" y="0" width="1100" height="240">${slats}</mask>` +
    `<g opacity=".34" transform="translate(0 388) scale(1 -1)"><g mask="url(#eve-slats)">${hull}</g></g>` +
    streaks +
    `<g style="filter:brightness(.82)">${hull}</g>` +
    `<path d="M88 112V-118M840 100V-118" stroke="${c.pole}" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="88" cy="-120" r="8" fill="${c.knob}"/><circle cx="840" cy="-120" r="8" fill="${c.knob}"/>` +
    `<path d="${cord}" fill="none" stroke="${c.cord}" stroke-width="3"/>` +
    lamps +
    (art ? foam : "")
  );
}

export function placeBoat(svg: SVGSVGElement, g: Stage) {
  const width = g.phone ? g.w * 0.98 : Math.min(g.w * 0.58, 860, (g.h * 0.46 * 920) / 340);
  const k = width / 920;
  const wy = g.h - Math.max(g.phone ? 54 : 34, (g.h - g.quay) * 0.24);
  svg.setAttribute("viewBox", `0 ${TOP} 920 480`);
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(480 * k));
  svg.style.left = `${(g.w - width) / 2}px`;
  svg.style.top = `${wy - (196 - TOP) * k}px`;
}
