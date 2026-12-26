/* Owns the canvases and the boat inside one element, and draws the sky of any second onto them. */
import { EVE_SPARKS } from "@/themes/erg-seasonal-new-year-eve";

import { textPoints, type EveArt } from "./art";
import { boatMarkup, paintSky, placeBoat } from "./scenery";
import { buildShow, type Show } from "./show";
import { overlay, reflect } from "./heads";
import { trail, type Ages, type Sky } from "./sparks";
import { isPhone, stageFor, type Stage } from "./stage";

export type Painter = {
  /** Draws second `t` (0 is midnight). Reduced motion gets one still sky. */
  render(t: number): void;
  /** Lays everything out again for the element's size. */
  resize(): void;
  setArt(art: EveArt): void;
  /** Below 1 draws fewer sparks. */
  slowDown(): void;
  show(): Show;
  stage(): Stage;
  dispose(): void;
};

export function createPainter(root: HTMLElement, art: EveArt | null, { words, still }: { words: string[]; still: boolean }): Painter {
  const canvas = () => document.createElement("canvas");
  const [bg, trails, top, water] = [canvas(), canvas(), canvas(), canvas()] as const;
  const boat = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  boat.setAttribute("aria-hidden", "true");
  const amb = document.createElement("div");
  amb.className = "eve-amb";
  root.append(bg, trails, top, water, amb, boat);

  let sky: Sky;
  let drawnAt = -99;
  let lit = -1;
  let quality = 1;

  function resize() {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    // the stage goes with the picture on it; the screen's own picture may still be on its way
    const phone = art?.phone ?? isPhone(w, h);
    const stage = stageFor({ w, h, phone });
    const { lite } = stage;
    const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2);
    for (const c of [bg, trails, top]) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
    }
    water.width = Math.round(w / 2);
    water.height = Math.round((h - stage.quay) / 2);
    water.style.width = `${w}px`;
    water.style.height = `${h - stage.quay}px`;
    water.style.top = `${stage.quay}px`;
    const back = bg.getContext("2d")!;
    back.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintSky(back, stage, art);
    boat.innerHTML = boatMarkup(art);
    placeBoat(boat, stage);
    lit = -1;

    // a phone breaks a long name into two lines
    const lines = w < 700 ? words.flatMap((word) => word.split(" ")) : words;
    const text = textPoints(lines, w * (phone ? 0.88 : 0.64), stage.sky * (lines.length > 1 ? 0.3 : 0.5), lite ? 340 : 800);
    const digit = textPoints(["1"], w, stage.sky * 0.5, Math.round(110 * (lite ? 0.55 : 1)));
    const show = buildShow({ w, h, phone }, text.points, { digit: digit.points, step: text.step });
    sky = { stage, show, dpr, trails: trails.getContext("2d")!, top: top.getContext("2d")!, water: water.getContext("2d")!, words: text, roof: art ? stage.roof : [[0, stage.quay], [w, stage.quay]], keep: 1, quality, fade: 0 };
    drawnAt = -99;
  }

  /** Refills an empty trail canvas with the last moments, so any second can be drawn directly. */
  function replay(t: number, ages?: Ages) {
    sky.trails.setTransform(1, 0, 0, 1, 0, 0);
    sky.trails.clearRect(0, 0, trails.width, trails.height);
    sky.fade = 0;
    for (let s = 66; s >= 0; s--) {
      const back = s / 60;
      if (ages) trail(sky, 0, 1 / 60, ages.map((a) => (a == null ? null : a - back)));
      else if (t - back > 0) trail(sky, t - back, 1 / 60);
    }
  }

  function lanterns(t: number) {
    const n = t < 0 ? Math.min(10, Math.max(0, 11 - Math.ceil(-t))) : 10;
    if (n === lit) return;
    lit = n;
    boat.querySelectorAll(".lamp").forEach((lamp) => lamp.classList.toggle("lit", Number(lamp.getAttribute("data-i")) < n));
  }

  resize();
  return {
    resize,
    setArt(next) {
      art = next;
      resize();
    },
    slowDown() {
      quality = sky.quality = 0.6;
    },
    show: () => sky.show,
    stage: () => sky.stage,
    render(t) {
      lanterns(t);
      if (still) {
        const ages: Ages = t < 0 ? [] : sky.show.bursts.map(() => null);
        if (t >= 0) sky.show.still.forEach(([i, age]) => (ages[i] = age));
        replay(0, ages);
        overlay(sky, 0, ages);
        reflect(sky, 0);
        return;
      }
      const dt = t - drawnAt;
      if (dt < 0 || dt > 0.25) replay(t);
      else if (dt > 0) trail(sky, t, dt);
      drawnAt = t;
      const { light, colour } = overlay(sky, t);
      reflect(sky, t);
      amb.style.opacity = Math.min(0.2, light * 0.08).toFixed(3);
      amb.style.background = `radial-gradient(120% 90% at 50% 20%, ${EVE_SPARKS[colour]}, transparent 90%)`;
    },
    dispose() {
      // iOS keeps a canvas's memory until it has no size
      for (const c of [bg, trails, top, water, sky.words.canvas]) c.width = c.height = 0;
      for (const el of [bg, trails, top, water, amb, boat]) el.remove();
    },
  };
}
