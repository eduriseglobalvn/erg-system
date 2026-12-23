import { readdir, readFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** The public website must not hold code of the operational portals; those live in erg-system only. */
export async function findOperationalCode({ publicRoot, manifest }) {
  const root = join(publicRoot, "src");
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .filter((path) => manifest.forbiddenPublicPrefixes.some((prefix) => path.startsWith(prefix)))
    .sort();
}

async function main() {
  const scriptDirectory = dirname(fileURLToPath(import.meta.url));
  const manifest = JSON.parse(await readFile(join(scriptDirectory, "frontend-repository-ownership.json"), "utf8"));
  const paths = await findOperationalCode({ publicRoot: resolve(process.env.ERG_ROOT ?? "..", "erg"), manifest });

  if (paths.length) {
    console.error(`Operational portal code found in the public website (erg), move it to erg-system:\n${paths.join("\n")}`);
    process.exitCode = 1;
    return;
  }
  console.log("Frontend repository ownership check passed.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
