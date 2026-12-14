import { execFileSync } from "node:child_process";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(
  await readFile(path.join(root, "manifest.json"), "utf8")
);
const stage = path.join(root, "dist/firefox-stage");
const dist = path.join(root, "dist");
const xpi = path.join(dist, `acayread-${manifest.version}-firefox.xpi`);

await rm(stage, { recursive: true, force: true });
await rm(xpi, { force: true });
await mkdir(stage, { recursive: true });
await cp(path.join(root, "_locales"), path.join(stage, "_locales"), { recursive: true });
await cp(path.join(root, "src"), path.join(stage, "src"), { recursive: true });
await cp(path.join(root, "assets/icons"), path.join(stage, "assets/icons"), {
  recursive: true
});

const firefoxManifest = Object.assign({}, manifest);
delete firefoxManifest.minimum_chrome_version;
firefoxManifest.background = {
  scripts: ["src/shared/prefs.js", "src/shared/ai.js", "src/background.js"]
};
firefoxManifest.browser_specific_settings = {
  gecko: {
    id: "acayread@mcxen.github.io",
    strict_min_version: "142.0",
    data_collection_permissions: {
      required: ["none"],
      optional: ["websiteContent"]
    }
  },
  gecko_android: {
    strict_min_version: "142.0"
  }
};

await writeFile(
  path.join(stage, "manifest.json"),
  JSON.stringify(firefoxManifest, null, 2)
);

execFileSync(
  "zip",
  ["-r", "-X", xpi, "manifest.json", "_locales", "src", "assets/icons", "-x", "*.DS_Store"],
  { cwd: stage, stdio: "inherit" }
);

console.log(`\nBuilt ${xpi}`);
