import puppeteer from "puppeteer-core";
import path from "node:path";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chrome =
  process.env.CHROME_PATH ||
  "/Users/mcx/.cache/puppeteer/chrome/mac_arm-159.0.8154.59/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const testDir = path.join(root, "artifacts/matrix-extension");
const profile = path.join(root, "artifacts/matrix-profile");
const output = path.join(root, "artifacts/sites");
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36";

const FEEDS = [
  { name: "阮一峰", feed: "https://www.ruanyifeng.com/blog/atom.xml", home: "https://www.ruanyifeng.com/blog/" },
  { name: "少数派", feed: "https://sspai.com/feed", home: "https://sspai.com/" },
  { name: "36氪", feed: "https://36kr.com/feed", home: "https://36kr.com/" },
  { name: "InfoQ 中文", feed: "https://www.infoq.cn/feed", home: "https://www.infoq.cn/" },
  { name: "BBC 中文", feed: "https://feeds.bbci.co.uk/zhongwen/simp/rss.xml", home: "https://www.bbc.com/zhongwen/simp" },
  { name: "The Verge", feed: "https://www.theverge.com/rss/index.xml", home: "https://www.theverge.com/" },
  { name: "Smashing Magazine", feed: "https://www.smashingmagazine.com/feed/", home: "https://www.smashingmagazine.com/" },
  { name: "GitHub Blog", feed: "https://github.blog/feed/", home: "https://github.blog/" }
];

const STATIC_TARGETS = [
  { name: "Wikipedia", url: "https://en.wikipedia.org/wiki/Readability" },
  { name: "MDN", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide" },
  { name: "GitHub Readability", url: "https://github.com/mozilla/readability" },
  { name: "Hacker News", url: "https://news.ycombinator.com/" }
];

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

async function firstFeedArticle(feed) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(feed.feed, {
      headers: { "user-agent": UA, accept: "application/rss+xml,application/atom+xml,text/xml,*/*" },
      signal: controller.signal,
      redirect: "follow"
    });
    if (!response.ok) return null;
    const xml = await response.text();
    const atom = xml.match(/<entry[\s\S]*?<\/entry>/i);
    const item = xml.match(/<item[\s\S]*?<\/item>/i);
    const block = atom ? atom[0] : item ? item[0] : "";
    if (!block) return null;
    const atomLink = block.match(/<link[^>]+href=["']([^"']+)["']/i);
    const rssLink = block.match(/<link>\s*(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?\s*<\/link>/i);
    const link = decodeEntities((atomLink ? atomLink[1] : rssLink ? rssLink[1] : "").trim());
    return /^https?:\/\//i.test(link) ? link : null;
  } catch (error) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function buildTargets() {
  const targets = [];
  for (const feed of FEEDS) {
    const url = await firstFeedArticle(feed);
    targets.push({ name: feed.name, url: url || feed.home, fromFeed: Boolean(url) });
  }
  targets.push(...STATIC_TARGETS.map((item) => ({ ...item, fromFeed: false })));
  return targets;
}

await rm(testDir, { recursive: true, force: true });
await rm(profile, { recursive: true, force: true });
await mkdir(testDir, { recursive: true });
await mkdir(output, { recursive: true });
await cp(path.join(root, "src"), path.join(testDir, "src"), { recursive: true });
await cp(path.join(root, "assets"), path.join(testDir, "assets"), { recursive: true });
const manifest = JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8"));
manifest.host_permissions = ["<all_urls>"];
await writeFile(path.join(testDir, "manifest.json"), JSON.stringify(manifest, null, 2));

const targets = await buildTargets();
console.log("TARGETS", targets.map((item) => `${item.name}: ${item.url}`));

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  userDataDir: profile,
  args: [
    "--no-first-run",
    "--no-default-browser-check",
    `--disable-extensions-except=${testDir}`,
    `--load-extension=${testDir}`,
    "--lang=zh-CN",
    "--disable-blink-features=AutomationControlled"
  ],
  defaultViewport: { width: 1280, height: 800 }
});

const report = [];

try {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  const workerTarget = browser
    .targets()
    .find((target) => target.url().includes("/src/background.js"));
  if (!workerTarget) throw new Error("service worker not found");
  const worker = await workerTarget.worker();
  const page = await browser.newPage();
  await page.setUserAgent(UA);
  await page.setExtraHTTPHeaders({ "accept-language": "zh-CN,zh;q=0.9,en;q=0.8" });

  for (const target of targets) {
    const started = Date.now();
    const entry = {
      name: target.name,
      url: target.url,
      finalUrl: "",
      fromFeed: target.fromFeed,
      status: "error",
      http: null,
      title: "",
      chars: 0,
      paragraphs: 0,
      images: 0,
      headings: 0,
      railItems: 0,
      ms: 0,
      error: ""
    };
    try {
      const response = await page.goto(target.url, {
        waitUntil: "domcontentloaded",
        timeout: 60000
      });
      entry.http = response ? response.status() : null;
      await new Promise((resolve) => setTimeout(resolve, 1800));
      entry.finalUrl = page.url();
      const rawText = await page.evaluate(
        () => (document.body && document.body.innerText ? document.body.innerText.length : 0)
      );
      if (rawText < 100) {
        await new Promise((resolve) => setTimeout(resolve, 2500));
      }
      const tabId = await worker.evaluate(async (url) => {
        const tabs = await chrome.tabs.query({});
        const tab = tabs.find((item) => item.url === url) ||
          tabs.find((item) => item.url && item.url.startsWith(url.split("?")[0]));
        return tab ? tab.id : null;
      }, page.url());
      if (!tabId && tabId !== 0) throw new Error("tab id not found");
      await worker.evaluate(async (id) => toggleTab(id), tabId);
      await new Promise((resolve) => setTimeout(resolve, 1600));

      const state = await page.evaluate(() => {
        const host = document.getElementById("acayread-host");
        if (!host || !host.shadowRoot) {
          return {
            open: false,
            raw: document.body ? document.body.innerText.slice(0, 200) : ""
          };
        }
        const shadow = host.shadowRoot;
        const content = shadow.querySelector(".content");
        return {
          open: true,
          title: shadow.querySelector(".title")?.textContent || "",
          chars: content ? content.innerText.length : 0,
          paragraphs: shadow.querySelectorAll(".content p").length,
          images: shadow.querySelectorAll(".content img").length,
          headings: shadow.querySelectorAll(".content h1,.content h2,.content h3,.content h4").length,
          railItems: shadow.querySelectorAll(".railNav a").length,
          sample: content ? content.innerText.slice(0, 240) : "",
          site: shadow.querySelector(".site")?.textContent || ""
        };
      });

      Object.assign(entry, state);
      if (!state.open) {
        entry.status = "no-reader";
        entry.error = "reader did not open (restricted page or extraction failure)";
      } else if (state.chars < 200) {
        entry.status = "thin";
        entry.error = "content shorter than 200 chars";
      } else {
        entry.status = "ok";
      }
      const slug = target.name
        .replace(/[^\w\u4e00-\u9fa5]+/g, "-")
        .replace(/^-|-$/g, "");
      if (state.open) {
        await page.screenshot({
          path: path.join(output, `${slug}.png`),
          clip: { x: 0, y: 0, width: 1280, height: 800 }
        });
      }
      await worker.evaluate(async (id) => {
        try {
          await chrome.tabs.sendMessage(id, { type: "ACAYREAD_CLOSE" });
        } catch (error) {
          /* ignore */
        }
      }, tabId);
    } catch (error) {
      entry.status = "error";
      entry.error = String(error && error.message ? error.message : error).slice(0, 240);
    }
    entry.ms = Date.now() - started;
    report.push(entry);
    console.log(
      `${entry.status.toUpperCase().padEnd(9)} ${entry.name.padEnd(20)} ${String(entry.chars).padStart(6)} chars  p=${entry.paragraphs} img=${entry.images} rail=${entry.railItems}  ${entry.ms}ms${
        entry.error ? `  ${entry.error}` : ""
      }`
    );
  }
} finally {
  await writeFile(
    path.join(root, "artifacts/site-matrix.json"),
    JSON.stringify(report, null, 2)
  );
  const lines = [
    "# Site matrix",
    "",
    "| Status | Site | Chars | P | Img | Rail | ms | Note |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |"
  ];
  report.forEach((item) => {
    lines.push(
      `| ${item.status} | ${item.name} | ${item.chars} | ${item.paragraphs} | ${item.images} | ${item.railItems} | ${item.ms} | ${item.error || ""} |`
    );
  });
  await writeFile(path.join(root, "artifacts/site-matrix.md"), lines.join("\n") + "\n");
  await browser.close();
}
