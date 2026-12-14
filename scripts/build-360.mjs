import { execFileSync } from "node:child_process";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(
  await readFile(path.join(root, "manifest.json"), "utf8")
);
const stage = path.join(root, "dist/360-stage");
const zipPath = path.join(
  root,
  "dist",
  `acayread-${manifest.version}-360.zip`
);

await rm(stage, { recursive: true, force: true });
await rm(zipPath, { force: true });
await mkdir(stage, { recursive: true });
await cp(path.join(root, "_locales"), path.join(stage, "_locales"), { recursive: true });
await cp(path.join(root, "src"), path.join(stage, "src"), { recursive: true });
await cp(path.join(root, "assets/icons"), path.join(stage, "assets/icons"), {
  recursive: true
});

const legacy = {
  manifest_version: 2,
  name: manifest.name,
  short_name: manifest.short_name,
  version: manifest.version,
  default_locale: manifest.default_locale,
  description: manifest.description,
  icons: manifest.icons,
  browser_action: {
    default_title: "镜月阅读",
    default_popup: "src/popup.html",
    default_icon: manifest.action.default_icon
  },
  background: {
    scripts: ["src/shared/prefs.js", "src/shared/ai.js", "src/background.js"],
    persistent: false
  },
  permissions: [
    "activeTab",
    "storage",
    "contextMenus",
    "downloads"
  ],
  optional_permissions: ["https://*/*", "http://*/*"],
  commands: manifest.commands,
  options_page: "src/options.html",
  homepage_url: manifest.homepage_url
};

await writeFile(
  path.join(stage, "manifest.json"),
  JSON.stringify(legacy, null, 2)
);

execFileSync(
  "zip",
  ["-r", "-X", zipPath, "manifest.json", "_locales", "src", "assets/icons", "-x", "*.DS_Store"],
  { cwd: stage, stdio: "inherit" }
);

console.log(`\nBuilt ${zipPath}`);
