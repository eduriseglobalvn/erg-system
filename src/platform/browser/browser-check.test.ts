import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const source = readFileSync(resolve(process.cwd(), "public/browser-check.js"), "utf8");
const run = (supported: boolean, agent: string) => {
  vi.stubGlobal("CSS", { supports: () => supported });
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(agent);
  new Function(source)();
  return document.getElementById("root")!.textContent ?? "";
};

beforeEach(() => { document.body.innerHTML = '<div id="root"></div>'; });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("stays silent on a browser that runs the app", () => {
  expect(run(true, "Chrome/140")).toBe("");
});

it("tells an old iPad to update iPadOS", () => {
  const text = run(false, "Mozilla/5.0 (iPad; CPU OS 12_5_7 like Mac OS X)");
  expect(text).toContain("iPadOS hoặc iOS 15");
  expect(text).toContain("12_5_7");
});

it("tells an old computer browser to update", () => {
  expect(run(false, "Mozilla/5.0 (Windows NT 6.1) Chrome/80")).toContain("cập nhật trình duyệt");
});

it("is loaded by the page and never cached by the web server", () => {
  expect(readFileSync(resolve(process.cwd(), "index.html"), "utf8")).toContain('src="/browser-check.js"');
  expect(readFileSync(resolve(process.cwd(), "deploy/nginx/default.conf.template"), "utf8")).toContain("location = /browser-check.js");
});
