import puppeteer from "puppeteer-core";
import http from "node:http";
import path from "node:path";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chrome =
  process.env.CHROME_PATH ||
  "/Users/mcx/.cache/puppeteer/chrome/mac_arm-159.0.8154.59/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const testDir = path.join(root, "artifacts/ai-extension");
const profile = path.join(root, "artifacts/ai-profile");
const sectionPayload = {
  sections: [
    { title: "第一节", level: 2, index: 0 },
    { title: "第二节", level: 3, index: 1 }
  ]
};

const server = http.createServer((req, res) => {
  let body = "";
  req.on("data", (chunk) => {
    body += chunk;
  });
  req.on("end", () => {
    const authorized = req.headers.authorization === "Bearer test-key";
    res.writeHead(authorized ? 200 : 401, {
      "content-type": "application/json"
    });
    if (!authorized) {
      res.end(JSON.stringify({ error: "unauthorized" }));
      return;
    }
    res.end(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify(sectionPayload)
            }
          }
        ]
      })
    );
  });
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;

await rm(testDir, { recursive: true, force: true });
await rm(profile, { recursive: true, force: true });
await mkdir(testDir, { recursive: true });
await cp(path.join(root, "src"), path.join(testDir, "src"), { recursive: true });
await cp(path.join(root, "assets"), path.join(testDir, "assets"), {
  recursive: true
});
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
    "--lang=zh-CN"
  ]
});

try {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  const workerTarget = browser
    .targets()
    .find((target) => target.url().includes("/src/background.js"));
  if (!workerTarget) throw new Error("service worker not found");
  const worker = await workerTarget.worker();

  const result = await worker.evaluate(
    async ({ port }) => {
      await chrome.storage.local.set({
        acayAiConfig: {
          enabled: true,
          auto: true,
          endpoint: `http://127.0.0.1:${port}/v1/chat/completions`,
          model: "mock-model",
          apiKey: "test-key",
          maxChars: 4000
        }
      });
      const toc = await requestAiToc({
        title: "测试文章",
        description: "测试摘要",
        blocks: [
          { i: 0, tag: "p", text: "第一段正文" },
          { i: 1, tag: "h2", text: "第一节" },
          { i: 2, tag: "p", text: "第二段正文" }
        ]
      });
      const test = await testAi();
      return { toc, test };
    },
    { port }
  );
  console.log("AI_RESULT", result);
  if (!result.toc.ok || result.toc.sections.length !== 2) process.exitCode = 1;
  if (!result.test.ok) process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
