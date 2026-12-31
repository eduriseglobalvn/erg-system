// Draws the shop's pictures: each wearable on its own (cut from a PET model) and the coin, gem, seed and food bowl: public/pets/shop/<key>.webp.
// Run `bun run dev -- --mode test --port 3001`, then: node scripts/pet-art/bake-shop.mjs [keys...]
// Needs Playwright's Chromium and Python with Pillow. Run it again when a wearable's model changes.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const SIDE = 240;
const OUT = "public/pets/shop";
/** The model the wearables are cut from, and the angle (degrees: to the side, up) each is seen from. */
const FROM = "meo";
const VIEWS = { bow: [-14, 8], len: [-22, 10], witch: [-22, 8], crown: [-18, 16], glass: [-24, 8], scarf: [-20, 14], sweater: [-20, 8], cape: [-28, 10], coin: [-26, 10], gem: [-16, 14], seed: [-10, 12], food: [-14, 26] };
const keys = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(VIEWS);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ ignoreHTTPSErrors: true });
await page.route("**/bake", (route) => route.fulfill({ contentType: "text/html", body: '<!doctype html><script type="module" src="/@vite/client"></script>' }));
await page.goto(`${process.env.BASE ?? "http://localhost:3001"}/bake`);
await page.waitForFunction(() => "__PET_MODEL_VERSIONS__" in globalThis);
mkdirSync(OUT, { recursive: true });
for (const key of keys) {
  const png = await page.evaluate(async ({ key, from, view, SIDE }) => {
    const { draw } = await import("/scripts/pet-art/shop-scene.mjs");
    return draw(key, from, view, SIDE * 2);
  }, { key, from: FROM, view: VIEWS[key], SIDE });
  execFileSync("python3", ["-I", "-c", `
import sys, io, base64
from PIL import Image
im = Image.open(io.BytesIO(base64.b64decode(sys.stdin.read()))).convert("RGBA").resize((int(sys.argv[2]),) * 2, Image.LANCZOS)
im.save(sys.argv[1], quality=86, alpha_quality=90, method=6)
`, join(OUT, `${key}.webp`), String(SIDE)], { input: png });
  console.log(key);
}
await browser.close();
