import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(resolve(process.cwd(), file), "utf8");

describe("Tailwind stays removed", () => {
  it("has no Tailwind packages in package.json", () => {
    const pkg = JSON.parse(read("package.json")) as { dependencies?: object; devDependencies?: object };
    const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    expect(names.filter((name) => /tailwind|^clsx$|^tw-animate/.test(name))).toEqual([]);
  });

  it("has no Tailwind plugin in vite.config.ts", () => {
    expect(read("vite.config.ts")).not.toMatch(/tailwind/i);
  });

  it("has no Tailwind directives in globals.css", () => {
    expect(read("src/styles/globals.css")).not.toMatch(/@import\s+["']tailwindcss|@apply|@theme|@custom-variant|@plugin/);
  });
});
