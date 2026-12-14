import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ignored = new Set([".git", "node_modules", "dist", "artifacts"]);
const allowed = new Set(["acayread@mcxen.github.io"]);
const emailPattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const findings = [];

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (ignored.has(entry.name)) continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(target);
      continue;
    }
    if (!entry.isFile()) continue;
    const buffer = await readFile(target);
    if (buffer.includes(0)) continue;
    const text = buffer.toString("utf8");
    for (const match of text.matchAll(emailPattern)) {
      if (allowed.has(match[0])) continue;
      findings.push({
        file: path.relative(root, target),
        line: text.slice(0, match.index).split("\n").length
      });
    }
  }
}

await walk(root);

if (findings.length) {
  for (const finding of findings) {
    console.error(`${finding.file}:${finding.line}: unexpected email-like value`);
  }
  process.exitCode = 1;
} else {
  console.log("No unexpected email-like values found.");
}
