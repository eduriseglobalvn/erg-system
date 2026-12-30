// Draws every PET's motion loop (idle, then its wave) for lists of PETs: public/pets3d/<species>.loop.webp.
// Run `bun run dev -- --mode test --port 3001`, then: node scripts/pet-art/bake-loops.mjs [species...]
// Needs Playwright's Chromium and Python with Pillow. Run it again when a model changes.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const SIDE = 160;
// A legendary's moving halo and clouds weigh four times a plain PET: a lower quality there.
const QUALITY = { colour: 60, alpha: 80 };
const LEGENDARY_QUALITY = { colour: 32, alpha: 40 };
const STEP_MS = 50;
const IDLE_MS = 3200;
const WAVE_MS = 2400;
const OUT = "public/pets3d";
const species = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(OUT).filter((f) => f.endsWith(".glb")).map((f) => f.slice(0, -4));

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
// The stage draws on requestAnimationFrame: here the script turns its clock by hand.
await page.addInitScript(() => {
  let next = null;
  let now = 1000;
  window.requestAnimationFrame = (f) => ((next = f), 1);
  window.turn = (ms) => { now += ms; const f = next; next = null; f?.(now); };
});
await page.route("**/bake", (route) => route.fulfill({ contentType: "text/html", body: '<!doctype html><script type="module" src="/@vite/client"></script>' }));
await page.goto(`${process.env.BASE ?? "http://localhost:3001"}/bake`);
// The client sets the values of vite.config's define, which the stage reads.
await page.waitForFunction(() => "__PET_MODEL_VERSIONS__" in globalThis);
for (const key of species) {
  const { frames, legendary } = await page.evaluate(async ({ key, SIDE, STEP_MS, IDLE_MS, WAVE_MS }) => {
    const { mountPetFigure } = await import("/src/features/elearning/student-pet/pet-stage-3d.ts");
    const { tierOf } = await import("/src/features/elearning/student-pet/pet-model.ts");
    // Drawn at twice the size and halved, for clean edges.
    const canvas = Object.assign(document.createElement("canvas"), { width: SIDE * 2, height: SIDE * 2 });
    document.body.replaceChildren(canvas);
    const small = Object.assign(document.createElement("canvas"), { width: SIDE, height: SIDE });
    const ctx = small.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    const state = { species: key, clip: "idle", worn: [], level: 6, legendary: tierOf(key) === "S", animate: true };
    let handle;
    await new Promise((ready, fail) => { handle = mountPetFigure(canvas, state, ready, () => fail(new Error(`no model: ${key}`))); });
    const shots = [];
    // The first round only sets the poses, so that the end of the second runs into its start.
    for (let round = 0; round < 2; round++) {
      for (const [clip, ms] of [["idle", IDLE_MS], ["wave", WAVE_MS]]) {
        handle.update({ ...state, clip });
        for (let t = 0; t < ms; t += STEP_MS) {
          window.turn(STEP_MS);
          if (!round) continue;
          ctx.clearRect(0, 0, SIDE, SIDE);
          ctx.drawImage(canvas, 0, 0, SIDE, SIDE);
          shots.push(small.toDataURL("image/png").split(",")[1]);
        }
      }
    }
    handle.dispose();
    return { frames: shots, legendary: state.legendary };
  }, { key, SIDE, STEP_MS, IDLE_MS, WAVE_MS });
  const quality = legendary ? LEGENDARY_QUALITY : QUALITY;
  const dir = mkdtempSync(join(tmpdir(), "pet-"));
  mkdirSync(OUT, { recursive: true });
  frames.forEach((png, i) => writeFileSync(join(dir, `${String(i).padStart(3, "0")}.png`), Buffer.from(png, "base64")));
  execFileSync("python3", ["-I", "-c", `
import sys, glob
from PIL import Image
frames = [Image.open(f).convert("RGBA") for f in sorted(glob.glob(sys.argv[1] + "/*.png"))]
frames[0].save(sys.argv[2], save_all=True, append_images=frames[1:], duration=int(sys.argv[3]), loop=0, quality=int(sys.argv[4]), alpha_quality=int(sys.argv[5]), method=6, minimize_size=True)
`, dir, join(OUT, `${key}.loop.webp`), String(STEP_MS), String(quality.colour), String(quality.alpha)]);
  rmSync(dir, { recursive: true });
  console.log(key, frames.length);
}
await browser.close();
