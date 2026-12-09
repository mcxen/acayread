import sharp from "sharp";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = await readFile(path.join(root, "assets/icon.svg"));
const outDir = path.join(root, "assets/icons");
await mkdir(outDir, { recursive: true });
await mkdir(path.join(root, "assets/store"), { recursive: true });

for (const size of [16, 32, 48, 128]) {
  await sharp(source, { density: 768 })
    .resize(size, size, { fit: "contain" })
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, `icon-${size}.png`));
  console.log(`icons/icon-${size}.png`);
}

await sharp(source, { density: 768 })
  .resize(512, 512)
  .png()
  .toFile(path.join(root, "assets/store/icon-512.png"));
console.log("assets/store/icon-512.png");
