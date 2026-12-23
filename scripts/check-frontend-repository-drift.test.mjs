import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { findOperationalCode } from "./check-frontend-repository-drift.mjs";

const manifest = { forbiddenPublicPrefixes: ["features/lcms/", "platform/auth/"] };

async function publicRepository(context, files) {
  const publicRoot = await mkdtemp(join(tmpdir(), "erg-repository-drift-"));
  context.after(() => rm(publicRoot, { recursive: true, force: true }));
  for (const file of files) {
    const path = join(publicRoot, "src", file);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, "", "utf8");
  }
  return publicRoot;
}

test("accepts a public website without operational code", async (context) => {
  const publicRoot = await publicRepository(context, ["pages/index.astro", "components/news/List.astro"]);

  assert.deepEqual(await findOperationalCode({ publicRoot, manifest }), []);
});

test("names each operational file found in the public website", async (context) => {
  const publicRoot = await publicRepository(context, ["pages/index.astro", "features/lcms/quiz/editor.tsx", "platform/auth/session.ts"]);

  assert.deepEqual(await findOperationalCode({ publicRoot, manifest }), ["features/lcms/quiz/editor.tsx", "platform/auth/session.ts"]);
});

test("fails when the public website has no src folder, instead of passing on nothing", async (context) => {
  const publicRoot = await publicRepository(context, []);

  await assert.rejects(findOperationalCode({ publicRoot, manifest }), { code: "ENOENT" });
});
