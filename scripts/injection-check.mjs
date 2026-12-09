import puppeteer from "puppeteer-core";
import path from "node:path";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chrome =
  process.env.CHROME_PATH ||
  "/Users/mcx/.cache/puppeteer/chrome/mac_arm-159.0.8154.59/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const testDir = path.join(root, "artifacts/test-extension");
const profile = path.join(root, "artifacts/injection-profile");

await rm(testDir, { recursive: true, force: true });
await rm(profile, { recursive: true, force: true });
await mkdir(testDir, { recursive: true });
await cp(path.join(root, "src"), path.join(testDir, "src"), { recursive: true });
await cp(path.join(root, "assets"), path.join(testDir, "assets"), { recursive: true });
const manifest = JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8"));
manifest.host_permissions = ["<all_urls>"];
await writeFile(
  path.join(testDir, "manifest.json"),
  JSON.stringify(manifest, null, 2)
);

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  userDataDir: profile,
  args: [
    "--no-first-run",
    "--no-default-browser-check",
    `--disable-extensions-except=${testDir}`,
    `--load-extension=${testDir}`,
    "--window-size=1280,800",
    "--lang=zh-CN"
  ],
  defaultViewport: { width: 1280, height: 800 }
});

try {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  const workerTarget = browser
    .targets()
    .find((target) => target.url().includes("/src/background.js"));
  if (!workerTarget) throw new Error("service worker not found");
  const worker = await workerTarget.worker();

  const page = await browser.newPage();
  await page.goto("https://mp.weixin.qq.com/s/9zl7sX8lXLJYsAGKlACimw", {
    waitUntil: "domcontentloaded",
    timeout: 90000
  });
  await page.waitForSelector("#js_content", { timeout: 60000 });
  await new Promise((resolve) => setTimeout(resolve, 1200));

  const first = await worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return toggleTab(tab.id);
  });
  await new Promise((resolve) => setTimeout(resolve, 1200));
  console.log("TOGGLE_RESULT", first);

  const opened = await page.evaluate(() => {
    const host = document.getElementById("acayread-host");
    if (!host || !host.shadowRoot) return { open: false };
    const shadow = host.shadowRoot;
    return {
      open: shadow.querySelector(".ov").className.includes("layout-book"),
      title: shadow.querySelector(".title")?.textContent,
      rail: [...shadow.querySelectorAll(".railNav a")].map((a) => a.textContent),
      appendix: !shadow.querySelector(".appendix")?.hidden,
      paragraphs: shadow.querySelectorAll(".content p").length,
      badge: null
    };
  });
  console.log("OPENED", opened);

  const badge = await worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return chrome.action.getBadgeText({ tabId: tab.id });
  });
  console.log("BADGE", badge);

  await page.screenshot({
    path: path.join(root, "artifacts/reader-extension-1280x800.png"),
    clip: { x: 0, y: 0, width: 1280, height: 800 }
  });

  const second = await worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return toggleTab(tab.id);
  });
  await new Promise((resolve) => setTimeout(resolve, 500));
  const closed = await page.evaluate(() => !document.getElementById("acayread-host"));
  console.log("CLOSE_RESULT", second, { closed });
  if (!opened.title || !closed) process.exitCode = 1;
} finally {
  await browser.close();
}
