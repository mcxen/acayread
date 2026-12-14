import { execFileSync } from "node:child_process";
import { mkdir, rm, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(
  await readFile(path.join(root, "manifest.json"), "utf8")
);
const dist = path.join(root, "dist");
const zipPath = path.join(dist, `acayread-${manifest.version}.zip`);

await mkdir(dist, { recursive: true });
await rm(zipPath, { force: true });

execFileSync(
  "zip",
  [
    "-r",
    "-X",
    zipPath,
    "manifest.json",
    "_locales",
    "src",
    "assets/icons",
    "-x",
    "*.DS_Store",
    "-x",
    "*__MACOSX*"
  ],
  { cwd: root, stdio: "inherit" }
);

console.log(`\nBuilt ${zipPath}`);
